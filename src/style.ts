/** Le bandeau se fond, à gauche, dans la couleur du mur calculée par tools/scenes. */
export const STYLE = `
:host{display:block;container-type:inline-size;-webkit-tap-highlight-color:transparent}
ha-card{display:block;overflow:hidden;font-family:var(--ha-font-family-body,Roboto,sans-serif);color:var(--primary-text-color,#212121);--ink:var(--primary-text-color,#212121);--soft:color-mix(in srgb,var(--ink) 66%,transparent);--line:color-mix(in srgb,var(--ink) 16%,transparent);--panel:color-mix(in srgb,var(--ink) 7%,transparent);--deep:color-mix(in srgb,var(--tint) 74%,#a85f10);--word:color-mix(in srgb,var(--tint) 42%,var(--ink))}
button{font:inherit;color:inherit;border:0;padding:0;margin:0;background:none;cursor:pointer}
[hidden]{display:none!important}
img{user-select:none;-webkit-user-select:none;pointer-events:none}
.band{position:relative;height:clamp(100px,20cqw,190px);overflow:hidden;isolation:isolate;background:#d3c9bc}
.band>img,.band .lum img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:100% 50%}
.night{opacity:0;transition:opacity 1s}.dark .night{opacity:1}
.band::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#d3c9bcf2 30%,#d3c9bcb0 48%,#d3c9bc00 66%)}
.band.dark::after{background:linear-gradient(90deg,#2b2b34e6 30%,#2b2b34a0 48%,#2b2b3400 66%)}
.lum{position:absolute;inset:0;isolation:isolate;opacity:0;transition:opacity .9s cubic-bezier(.3,0,.4,1)}.on .lum{transition:opacity .35s cubic-bezier(.1,.7,.3,1)}
.band .lum{mix-blend-mode:screen}
.tint{position:absolute;inset:0;mix-blend-mode:multiply;background:var(--tint);transition:background-color .4s}
.live .lum,.live .tint,.live .halo{transition:none}.gone img{filter:grayscale(1)}
.open{position:absolute;inset:0;z-index:1;width:100%;display:flex;align-items:center;padding:0 0 0 65px;text-align:start;color:#2b2824}.dark .open{color:#fff}
.badge{position:absolute;z-index:2;left:14px;top:calc(50% - 20px);width:40px;height:40px;border-radius:50%;background:#ffffffc4}.dark .badge{background:#ffffff24}
.badge::after{content:"";position:absolute;inset:-4px}.badge img{position:absolute;inset:6px;width:28px;height:28px}.badge:disabled{cursor:default}
.chev{position:absolute;right:10px;bottom:10px;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:#ffffffe0;transition:transform .3s}.dark .chev{background:#4a4a52d9}.chev svg{width:18px}.exp .chev{transform:rotate(180deg)}
.txt{min-width:0;max-width:66%}.l1{display:flex;align-items:center;gap:8px}
.name{font-size:16.5px;line-height:1.25;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.chip{flex:none;display:flex;align-items:center;gap:5px;font-size:12.5px;line-height:20px;font-weight:500;padding:0 8px;border-radius:10px;background:#ffffffb8;color:#3b342b;white-space:pre}.dark .chip{background:#0000005c;color:#fff}
.chip::before{content:"";width:7px;height:7px;border-radius:50%;background:#8a8a8a}.on .chip::before{background:var(--tint)}
.sub{display:block;font-size:13px;line-height:1.35;opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fold{display:grid;grid-template-rows:0fr;visibility:hidden;transition:grid-template-rows .32s cubic-bezier(.3,0,.1,1),visibility .32s}.exp .fold{grid-template-rows:1fr;visibility:visible}
.clip{min-height:0;overflow:hidden}.body{padding:12px;display:grid;gap:12px}
.main{display:grid;grid-template-columns:150px minmax(0,1fr);gap:16px;align-items:center}
.panel{position:relative;height:172px;border-radius:14px;background:var(--panel);overflow:hidden}
.lamp{position:absolute;inset:0 38px 0 0;cursor:pointer;isolation:isolate}.flat .lamp{inset:0}.gone .lamp{cursor:default}
.box{position:absolute;left:50%;top:50%;width:108px;height:108px;transform:translate(-50%,-50%)}.box img{position:absolute;inset:0;width:100%;height:100%}
.box .lum{-webkit-mask-size:100% 100%;mask-size:100% 100%}
.halo{position:absolute;inset:-42%;border-radius:50%;background:radial-gradient(closest-side,var(--tint),transparent);opacity:0;transition:opacity .6s}
.slider{position:relative;cursor:pointer;touch-action:pan-y}.slider.off{opacity:.4;cursor:default}
.slider input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;pointer-events:none}
.bri{position:absolute;right:0;top:0;bottom:0;width:44px;touch-action:none}
.bri::before{content:"";position:absolute;left:21px;top:14px;bottom:14px;width:6px;border-radius:3px;background:linear-gradient(0deg,var(--deep) calc(var(--x)*100%),var(--line) calc(var(--x)*100%))}
.bri::after{content:"";position:absolute;left:15px;bottom:calc(5px + (100% - 28px)*var(--x));width:18px;height:18px;box-sizing:border-box;border-radius:50%;background:#fff;border:3px solid var(--deep)}
.bri.empty::before{background:var(--line)}.bri.empty::after{border-color:#9a9a9a}
.temp,.hue{height:36px}
.temp::before,.hue::before{content:"";position:absolute;inset:12px 0;border-radius:6px;background:var(--track);box-shadow:inset 0 0 0 1px #00000012}
.temp::after,.hue::after{content:"";position:absolute;top:7px;left:calc((100% - 22px)*var(--x));width:22px;height:22px;box-sizing:border-box;border:3px solid #fff;border-radius:50%;background:var(--dot);box-shadow:0 0 0 1px #00000014,0 1px 5px #0005}
.temp.empty::after,.hue.empty::after{opacity:0}
.pct{display:block;font-size:42px;line-height:1;font-weight:300;font-variant-numeric:tabular-nums;white-space:nowrap}.pct.word{font-size:28px}.pct small{font-size:16px;margin-left:4px;color:var(--soft)}
.tone,.watt{display:flex;align-items:center;gap:7px;font-size:14px;line-height:1.3;margin-top:7px}.tone{font-weight:500;color:var(--word)}.tone::before{content:"";flex:none;width:11px;height:11px;border-radius:50%;background:var(--tint);box-shadow:0 0 0 1px #0002}
.watt{color:var(--soft)}.watt svg{width:14px;margin:0 -1.5px}
.acts,.scenes{display:flex;flex-wrap:wrap;gap:8px}.acts{margin-top:12px}
.pill{display:flex;align-items:center;gap:7px;max-width:100%;height:40px;padding:0 13px;border-radius:20px;box-shadow:inset 0 0 0 1px var(--line);font-size:14px;font-weight:500;white-space:nowrap}.pill svg{flex:none;width:17px}.pill span{overflow:hidden;text-overflow:ellipsis}
.power{width:44px;height:44px;margin:-2px 0;border-radius:50%;display:grid;place-items:center;box-shadow:inset 0 0 0 1px var(--line)}.power svg{width:21px}.on .power{box-shadow:inset 0 0 0 1.5px var(--deep);color:var(--deep)}
.t{font-size:13.5px;font-weight:500;color:var(--soft);display:flex;justify-content:space-between}
.sw{display:flex;flex-wrap:wrap;gap:2px;margin:-4px -6px}
.sw button{width:40px;height:40px;display:grid;place-items:center;border-radius:50%}.sw button::before{content:"";width:26px;height:26px;border-radius:50%;background:var(--c);box-shadow:inset 0 0 0 1px #0000001f}
.sw button[aria-pressed=true]::before{box-shadow:inset 0 0 0 1px #0000001f,0 0 0 2.5px var(--ha-card-background,var(--card-background-color,#fff)),0 0 0 4.5px var(--deep)}
button:focus-visible,.slider:has(:focus-visible){outline:2px solid #d08a1e;outline-offset:2px}.open:focus-visible{outline-offset:-3px;border-radius:14px}.bri:has(:focus-visible){outline-offset:-3px;border-radius:14px}
@container(max-width:380px){.main{grid-template-columns:126px minmax(0,1fr);gap:12px}.box{width:88px;height:88px}.acts .pill{padding:0 11px}.txt{max-width:80%}.wide{display:none}.sw{gap:2px 0}.sw button{flex:0 0 20%}}
:host([still]) *{transition:none!important}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}`;
