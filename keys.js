// Windows key code and Electron shortcut name for every key that can be bound to replay / record.
const table={};
const add=(name,vk,acc)=>{table[name]=[vk,acc||name]};
for(const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789')add(c,c.charCodeAt(0));
for(let i=1;i<=24;i++)add('F'+i,111+i);
for(let i=0;i<10;i++)add('Numpad'+i,96+i,'num'+i);
add('Slash',191,'/');add('Semicolon',186,';');add('Equal',187,'=');add('Comma',188,',');add('Minus',189,'-');add('Period',190,'.');
add('Backquote',192,'`');add('BracketLeft',219,'[');add('Backslash',220,'\\');add('BracketRight',221,']');add('Quote',222,"'");
add('NumpadMultiply',106,'nummult');add('NumpadAdd',107,'numadd');add('NumpadSubtract',109,'numsub');add('NumpadDecimal',110,'numdec');add('NumpadDivide',111,'numdiv');
add('Insert',45);add('Delete',46);add('Home',36);add('End',35);add('PageUp',33);add('PageDown',34);
add('ArrowLeft',37,'Left');add('ArrowUp',38,'Up');add('ArrowRight',39,'Right');add('ArrowDown',40,'Down');
add('Space',32);add('Tab',9);add('Enter',13);add('Backspace',8);add('CapsLock',20,'Capslock');
add('NumpadEnter',13,'Enter');add('PrintScreen',44);add('NumLock',144,'Numlock');add('ScrollLock',145,'Scrolllock');
module.exports=table;
