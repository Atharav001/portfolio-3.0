// Adapted from Soheab's popup.js, MIT. Reuse its markup, styles and locales
// inside a shadow root without extension permissions or page-wide styles.
import markup from '../../../src/vendor/claude-snowroll/popup.html?raw'
import css from '../../../src/vendor/claude-snowroll/popup.css?raw'
import icon from '../../../src/vendor/claude-snowroll/icons/48.png'
import {SnowSettings,apply} from './settings.js'
const locales=import.meta.glob('../../../src/vendor/claude-snowroll/_locales/*/messages.json',{eager:true,import:'default'})
export function panel(onChange){
 const host=document.createElement('div')
 host.className='snow-settings'
 host.style.cssText='position:fixed;bottom:max(15px,env(safe-area-inset-bottom));left:112px;z-index:2147483002'
 document.body.append(host)
 const root=host.attachShadow({mode:'open'})
 const lang=navigator.language.split('-')[0]
 const language=({zh:'zh_CN',pt:'pt_BR'})[lang]||lang
 const table=code=>locales['../../../src/vendor/claude-snowroll/_locales/'+code+'/messages.json']
 const msg=key=>(table(language)||table('en'))[key].message
 const $=selector=>root.querySelector(selector)
 const body=markup.split('<body>')[1].split('<script')[0].replace('icons/48.png',icon)
 root.innerHTML=`<style>${css.replaceAll(':root',':host').replaceAll('body','.panel').replaceAll('html','.panel')}
 .panel{position:fixed;bottom:66px;left:12px;max-width:calc(100vw - 24px);max-height:calc(100dvh - 90px);overflow:auto;border:1px solid var(--stroke);border-radius:14px;box-shadow:0 10px 45px #0005;overscroll-behavior:contain}
 #open{background:#12131ce6;color:white;border:1px solid #ffffff40;border-radius:30px;width:34px;height:34px;font-size:19px;cursor:pointer}
 @media(max-width:520px),(max-height:600px){:host{left:56px!important}}
 </style><button type="button" id="open" aria-label="Snow settings" aria-expanded="false" title="Snow settings">❄</button>
 <div class="panel" data-lenis-prevent hidden role="region" aria-label="Snow settings">${body}</div>`
 const open=$('#open'),box=$('.panel')
 function toggle(visible){
 box.hidden=!visible
 open.setAttribute('aria-expanded',String(visible))
 open.textContent=visible?'×':'❄'
 }
 open.onclick=()=>toggle(box.hidden)
 document.addEventListener('pointerdown',e=>{if(!e.composedPath().includes(host))toggle(false)})
 root.addEventListener('keydown',e=>{if(e.key==='Escape'){toggle(false);open.focus()}})
  for (const element of root.querySelectorAll("[data-i18n]")) {
    element.textContent = msg(element.dataset.i18n);
  }
  if(language==="en")root.querySelector('[data-i18n="clearBar"]').textContent="Keep homepage buttons clear of ground snow"
  $("#ground").dataset.zero = msg("off");
  const inputs = [...root.querySelectorAll("[data-key]")];
  const { defaults } = SnowSettings;
  let settings = SnowSettings.load();

  // Each slider gets a reset button that is shown only while its value differs from the default.
  // It always takes up its space, so showing it doesn't move anything.
  const text = (input, value) => (value === 0 && input.dataset.zero) || `${value}${input.dataset.unit}`;
  const RESET_ICON =
    '<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M3 8a5 5 0 1 0 1.6-3.7"/><path d="M4.5 1.8v2.7h2.7"/></svg>';
  const DICE_ICON =
    '<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.3">' +
    '<rect x="2.5" y="2.5" width="11" height="11" rx="2.5"/>' +
    '<g fill="currentColor" stroke="none"><circle cx="5.6" cy="5.6" r="1"/><circle cx="10.4" cy="10.4" r="1"/><circle cx="8" cy="8" r="1"/></g></svg>';

  // A random value the slider could land on itself, so it lines up with its steps.
  function randomFor(input) {
    const [min, max] = SnowSettings.ranges[input.dataset.key];
    const step = Number(input.step) || 1;
    const value = min + step * Math.floor(Math.random() * (Math.floor((max - min) / step) + 1));
    return Math.round(value * 1000) / 1000;
  }

  const iconButton = (className, icon, label, title) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `icon ${className}`;
    button.innerHTML = icon;
    button.setAttribute("aria-label", label);
    button.title = title;
    return button;
  };

  const resets = new Map();
  for (const input of inputs) {
    if (input.type !== "range") continue;
    const key = input.dataset.key;
    const name = root.querySelector(`label[for="${input.id}"]`).textContent;
    const output = input.parentElement.querySelector("output");

    const dice = iconButton("dice", DICE_ICON, `${msg("random")}: ${name}`, msg("random"));
    dice.addEventListener("click", () => change({ ...settings, [key]: randomFor(input) }));

    const reset = iconButton("reset", RESET_ICON, `${msg("reset")}: ${name}`, `${msg("reset")}: ${text(input, defaults[key])}`);
    reset.addEventListener("click", () => {
      change({ ...settings, [key]: defaults[key] });
      input.focus(); // the button hides itself, so don't leave focus on it
    });

    output.before(dice, reset);
    resets.set(input, reset);
  }

  // Every slider and the two snow switches. "Use my settings" and undo are left as they are.
  $("#randomise").addEventListener("click", () => {
    const next = { ...settings, fallApart: Math.random() < 0.5, linkFlakes: Math.random() < 0.5 };
    for (const input of resets.keys()) next[input.dataset.key] = randomFor(input);
    change(next);
  });

  // Every slider and the two snow switches back to Claude's defaults; "Use my settings" and undo stay.
  const RESETTABLE = () => [...[...resets.keys()].map((input) => input.dataset.key), "fallApart", "linkFlakes"];
  const atDefaults = () => RESETTABLE().every((key) => settings[key] === defaults[key]);
  $("#resetAll").addEventListener("click", () => {
    if (atDefaults()) return;
    const next = { ...settings };
    for (const key of RESETTABLE()) next[key] = defaults[key];
    change(next);
  });

  function show() {
    for (const input of inputs) {
      const value = settings[input.dataset.key];
      if (input.type === "checkbox") {
        input.checked = value;
        continue;
      }
      const [min, max] = SnowSettings.ranges[input.dataset.key];
      [input.min, input.max] = [min, max];
      input.value = value;
      // Where the thumb's centre sits, so the accent fill ends under it (the thumb is 20 px).
      input.style.setProperty("--fill", `calc(10px + (100% - 20px) * ${(value - min) / (max - min)})`);
      input.parentElement.querySelector("output").value = text(input, value);
      resets.get(input).classList.toggle("shown", value !== defaults[input.dataset.key]);
    }
    const resetAll = $("#resetAll");
    resetAll.setAttribute("aria-disabled", String(atDefaults()));
    resetAll.title = atDefaults() ? msg("defaults") : msg("resetAll");
  }
  function change(next) {
    settings = SnowSettings.clean(next);
    show();
    SnowSettings.save(settings);apply(settings);onChange("tuning")
  }
  for (const input of inputs) {
    input.addEventListener("input", () => {
      change({ ...settings, [input.dataset.key]: input.type === "checkbox" ? input.checked : input.valueAsNumber });
    });
  }


 for(const button of root.querySelectorAll("[data-action]"))button.onclick=()=>onChange(button.dataset.action)
 show()
}
