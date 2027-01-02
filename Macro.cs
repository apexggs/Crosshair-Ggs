using System;using System.Collections.Generic;using System.Runtime.InteropServices;
public static class Macro{
 [StructLayout(LayoutKind.Sequential)]public struct MI{public int dx,dy;public uint data,flags,time;public IntPtr extra;}
 [StructLayout(LayoutKind.Sequential)]public struct KI{public ushort vk,scan;public uint flags,time;public IntPtr extra;}
 [StructLayout(LayoutKind.Explicit)]public struct U{[FieldOffset(0)]public MI mi;[FieldOffset(0)]public KI ki;}
 [StructLayout(LayoutKind.Sequential)]public struct INPUT{public uint type;public U u;}
 [DllImport("user32.dll")]static extern uint SendInput(uint n,INPUT[] i,int size);
 [DllImport("user32.dll")]static extern uint MapVirtualKey(uint code,uint type);
 static void Send(INPUT i){SendInput(1,new INPUT[]{i},Marshal.SizeOf(typeof(INPUT)));}
 static void Key(ushort vk,bool ext,bool down){var i=new INPUT();i.type=1;ushort scan=(ushort)MapVirtualKey(vk,0);
  i.u.ki.scan=scan;if(scan==0)i.u.ki.vk=vk;i.u.ki.flags=(uint)((scan!=0?8:0)|(ext?1:0)|(down?0:2));Send(i);}
 static void Mouse(int b,bool down){var i=new INPUT();i.type=0;
  i.u.mi.flags=(uint)(b==1?(down?2:4):b==2?(down?8:16):b==3?(down?32:64):(down?128:256));if(b>3)i.u.mi.data=(uint)(b-3);Send(i);}
 static void Do(string[] p,bool down){if(p[0]=="k")Key(ushort.Parse(p[1]),p[2]=="1",down);else Mouse(int.Parse(p[1]),down);}
 public static void Run(){var held=new Dictionary<string,string[]>();string line;Console.WriteLine("ready");Console.Out.Flush();
  while((line=Console.In.ReadLine())!=null){var p=line.Split(' ');if(p.Length<3)continue;bool down=p[p.Length-1]=="1";var id=p[0]+p[1];
   Do(p,down);if(down)held[id]=p;else held.Remove(id);}
  // the app has closed: let go of anything still held down
  foreach(var p in held.Values)Do(p,false);}
}