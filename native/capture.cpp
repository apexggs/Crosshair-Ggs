// Records the sound of one process (and its children) and writes raw PCM to stdout:
// 48 kHz, 16-bit, stereo. Usage: CrosshairAudio.exe <pid>. No network, no files.
// Uses the Windows process loopback API (Windows 10 2004 or newer).
#include <windows.h>
#include <mmdeviceapi.h>
#include <audioclient.h>
#include <audioclientactivationparams.h>
#include <stdio.h>
#include <stdlib.h>
#include <io.h>
#include <fcntl.h>
#include <vector>

struct Handler : IActivateAudioInterfaceCompletionHandler, IAgileObject {
    HANDLE done = CreateEventW(nullptr, FALSE, FALSE, nullptr);
    STDMETHODIMP QueryInterface(REFIID id, void** out) override {
        if (id == __uuidof(IUnknown) || id == __uuidof(IActivateAudioInterfaceCompletionHandler))
            *out = static_cast<IActivateAudioInterfaceCompletionHandler*>(this);
        else if (id == __uuidof(IAgileObject))
            *out = static_cast<IAgileObject*>(this);
        else { *out = nullptr; return E_NOINTERFACE; }
        return S_OK;
    }
    // lives on the stack of wmain for the whole program, so no reference counting
    STDMETHODIMP_(ULONG) AddRef() override { return 1; }
    STDMETHODIMP_(ULONG) Release() override { return 1; }
    STDMETHODIMP ActivateCompleted(IActivateAudioInterfaceAsyncOperation*) override { SetEvent(done); return S_OK; }
};

#define CHECK(x) do { HRESULT h_ = (x); if (FAILED(h_)) { fprintf(stderr, "line %d: 0x%08lx\n", __LINE__, (unsigned long)h_); return 1; } } while (0)

int wmain(int argc, wchar_t** argv) {
    DWORD pid = argc > 1 ? wcstoul(argv[1], nullptr, 10) : 0;
    HANDLE target = pid ? OpenProcess(SYNCHRONIZE, FALSE, pid) : nullptr;
    if (!pid) return 2;
    _setmode(_fileno(stdout), _O_BINARY);
    CHECK(CoInitializeEx(nullptr, COINIT_MULTITHREADED));

    AUDIOCLIENT_ACTIVATION_PARAMS params = {};
    params.ActivationType = AUDIOCLIENT_ACTIVATION_TYPE_PROCESS_LOOPBACK;
    params.ProcessLoopbackParams.TargetProcessId = pid;
    params.ProcessLoopbackParams.ProcessLoopbackMode = PROCESS_LOOPBACK_MODE_INCLUDE_TARGET_PROCESS_TREE;
    PROPVARIANT prop = {};
    prop.vt = VT_BLOB;
    prop.blob.cbSize = sizeof(params);
    prop.blob.pBlobData = reinterpret_cast<BYTE*>(&params);

    Handler handler;
    IActivateAudioInterfaceAsyncOperation* op = nullptr;
    CHECK(ActivateAudioInterfaceAsync(VIRTUAL_AUDIO_DEVICE_PROCESS_LOOPBACK, __uuidof(IAudioClient), &prop, &handler, &op));
    WaitForSingleObject(handler.done, INFINITE);
    HRESULT activated = E_FAIL;
    IUnknown* unknown = nullptr;
    CHECK(op->GetActivateResult(&activated, &unknown));
    CHECK(activated);
    IAudioClient* client = nullptr;
    CHECK(unknown->QueryInterface(__uuidof(IAudioClient), reinterpret_cast<void**>(&client)));

    WAVEFORMATEX format = { WAVE_FORMAT_PCM, 2, 48000, 48000 * 4, 4, 16, 0 };
    CHECK(client->Initialize(AUDCLNT_SHAREMODE_SHARED,
        AUDCLNT_STREAMFLAGS_LOOPBACK | AUDCLNT_STREAMFLAGS_EVENTCALLBACK | AUDCLNT_STREAMFLAGS_AUTOCONVERTPCM,
        200000, 0, &format, nullptr));
    IAudioCaptureClient* capture = nullptr;
    CHECK(client->GetService(__uuidof(IAudioCaptureClient), reinterpret_cast<void**>(&capture)));
    HANDLE ready = CreateEventW(nullptr, FALSE, FALSE, nullptr);
    CHECK(client->SetEventHandle(ready));
    CHECK(client->Start());

    std::vector<BYTE> silence;
    while (!target || WaitForSingleObject(target, 0) == WAIT_TIMEOUT) {
        WaitForSingleObject(ready, 500);
        UINT32 frames = 0;
        while (SUCCEEDED(capture->GetNextPacketSize(&frames)) && frames) {
            BYTE* data = nullptr;
            DWORD flags = 0;
            CHECK(capture->GetBuffer(&data, &frames, &flags, nullptr, nullptr));
            const size_t bytes = frames * format.nBlockAlign;
            if (flags & AUDCLNT_BUFFERFLAGS_SILENT) { silence.assign(bytes, 0); data = silence.data(); }
            const bool ok = fwrite(data, 1, bytes, stdout) == bytes && fflush(stdout) == 0;
            capture->ReleaseBuffer(frames);
            if (!ok) return 0;  // the app closed the pipe
        }
    }
    client->Stop();
    return 0;
}
