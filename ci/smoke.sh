#!/bin/bash
set -x
mkdir -p out
adb install -r app/build/outputs/apk/debug/test.apk > out/install.txt 2>&1
adb logcat -c
adb shell am start -W -n com.nuskhalab.app/app.store.ayurveda.MainActivity > out/start.txt 2>&1
sleep 35
adb exec-out screencap -p > out/screen.png
adb logcat -d -b crash > out/crash.txt 2>&1
adb logcat -d | grep -iE "AndroidRuntime|nuskhalab|ayurveda|FATAL|chromium" | tail -300 > out/logcat.txt
(adb shell pidof com.nuskhalab.app || echo "NOT RUNNING") > out/pid.txt
true
