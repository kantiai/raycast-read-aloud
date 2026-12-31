#!/bin/bash
# The real Raycast on a GitHub Mac, with the extension in development mode. A stand-in for the Mac's player writes down each sound file.
mkdir -p shots; brew install -q --cask raycast || exit 1
xattr -dr com.apple.quarantine /Applications/Raycast.app # This machine is thrown away after the test, so nobody is there to press Open.
defaults write com.raycast.macos onboardingCompleted -bool true; defaults write com.raycast.macos onboarding_canShowActivationHint -bool false
open -a Raycast; sleep 12; screencapture -x shots/1.png
npx ray develop > shots/develop.log 2>&1 & sleep 25; screencapture -x shots/2.png; cat shots/develop.log
echo "Your tea is ready. The cup is hot." | pbcopy
open "raycast://extensions/kantiai/read-aloud-offline/read-clipboard"; sleep 3; screencapture -x shots/3.png; pgrep -fl afplay
osascript -e 'tell application "System Events" to key code 36'; sleep 2; screencapture -x shots/4.png; pgrep -fl afplay
exit 0
