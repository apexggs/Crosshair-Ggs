"""Draws assets/stats.svg from live GitHub data and fills OWNER/REPO in README.md."""
import json, os, urllib.request

repo = os.environ.get("GITHUB_REPOSITORY", "OWNER/REPO")
owner = repo.split("/")[0]
token = os.environ.get("GITHUB_TOKEN")


def get(path):
    headers = {"Accept": "application/vnd.github+json", "User-Agent": "readme-stats"}
    if token:
        headers["Authorization"] = "Bearer " + token
    with urllib.request.urlopen(urllib.request.Request("https://api.github.com" + path, headers=headers)) as r:
        return json.load(r)


def card(values):
    out = ['<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="170" viewBox="0 0 1000 170">',
           "<style>text{font-family:'Segoe UI',system-ui,sans-serif;text-anchor:middle}"
           ".n{font-size:46px;font-weight:800}.l{font-size:13px;fill:#9a9a9a;letter-spacing:2px}"
           ".c{animation:up .7s ease-out both}.r{animation:spin 6s linear infinite}"
           "@keyframes up{from{opacity:0;translate:0 24px}}@keyframes spin{to{transform:rotate(360deg)}}</style>"]
    colors = ["#ffe600", "#22e5ff", "#38ff6a", "#ff4fd8", "#a66bff"]
    for i, ((label, value), color) in enumerate(zip(values, colors)):
        out.append(f'<g transform="translate({5 + i * 200},5)"><g class="c" style="animation-delay:{i * .15}s">'
                   f'<rect width="190" height="160" rx="18" fill="#0f0f0f" stroke="#262626"/>'
                   f'<g transform="translate(95,70)"><circle class="r" r="55" fill="none" stroke="{color}" stroke-width="2" stroke-dasharray="20 14" opacity=".55"/></g>'
                   f'<text x="95" y="86" class="n" fill="{color}">{value}</text><text x="95" y="148" class="l">{label}</text></g></g>')
    out.append("</svg>")
    return "".join(out)


if __name__ == "__main__":
    info = get(f"/repos/{repo}")
    user = get(f"/users/{owner}")
    downloads, page = 0, 1
    while True:
        releases = get(f"/repos/{repo}/releases?per_page=100&page={page}")
        downloads += sum(a["download_count"] for r in releases for a in r["assets"])
        if len(releases) < 100:
            break
        page += 1
    with open("assets/stats.svg", "w", encoding="utf-8") as f:
        f.write(card([("STARS", info["stargazers_count"]), ("FORKS", info["forks_count"]),
                      ("WATCHERS", info["subscribers_count"]), ("DOWNLOADS", downloads),
                      ("PUBLIC REPOS", user["public_repos"])]))
    with open("README.md", encoding="utf-8") as f:
        text = f.read()
    with open("README.md", "w", encoding="utf-8") as f:
        f.write(text.replace("OWNER/REPO", repo).replace("REPO_NAME", repo.split("/")[1]))
