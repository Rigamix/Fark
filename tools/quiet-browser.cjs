'use strict';
// Preload with node -r ./tools/quiet-browser.cjs for UI checks. This only
// touches Playwright in the current test process. No changes to the game,
// the user's browser profile, device preferences or the volume mixer.
const pw=require('playwright');
const mute=require('./mute-test-page.cjs');
const launch=pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch=async(options={})=>{
  const flags=[...(options.args||[]),'--mute-audio','--disable-audio-output'];
  const browser=await launch({...options,headless:true,args:[...new Set(flags)]});
  const open=browser.newContext.bind(browser);
  browser.newContext=async opts=>{
    const context=await open(opts);
    // Also applies to browser.newPage, popup windows and child frames.
    await mute(context);
    return context;
  };
  return browser;
};
for(const engine of [pw.webkit,pw.firefox]){
  engine.launch=async()=>{throw Error('Use Chromium for the silent desktop suite')};
}
