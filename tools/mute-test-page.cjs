'use strict';
// These are gameplay tests, not sound checks. Some WebKit builds can be
// audible even with media.muted set. Don't load a track or start a player.
// The page is disposable. No changes to saved game or system preferences.
module.exports = async function silenceGameplayTest(page) {
  await page.route('**/assets/Audio/**', route => route.fulfill({status:204}));
  await page.addInitScript(silence);
};
function silence(){
  // Run before the game and on every subsequent navigation and frame.
  for (const name of ['AudioContext','webkitAudioContext'])
    Object.defineProperty(window, name, {value:undefined, configurable:true});
  HTMLMediaElement.prototype.play = async function () { this.pause(); };
}
module.exports.silence=silence;
