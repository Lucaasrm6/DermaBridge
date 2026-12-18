param([string]$Tools,[string]$Platform,[string]$Jdk,[string]$Temp,[string]$Destination)
$ErrorActionPreference="Stop"
$env:JAVA_HOME=$Jdk
$env:Path="$Jdk\bin;$env:Path"
$jar="$Platform\android.jar"
function Check-Build { if($LASTEXITCODE -ne 0){throw "Android build failed ($LASTEXITCODE)"} }
New-Item -ItemType Directory -Path "$Temp/classes","$Temp/dex" -Force | Out-Null
& "$Jdk/bin/javac.exe" -source 8 -target 8 -encoding UTF-8 -classpath $jar -d "$Temp/classes" android/MainActivity.java
Check-Build
$classes=Get-ChildItem "$Temp/classes" -Recurse -Filter *.class | Select-Object -ExpandProperty FullName
& "$Jdk/bin/java.exe" -cp "$Tools/lib/d8.jar" com.android.tools.r8.D8 --min-api 26 --lib $jar --output "$Temp/dex" $classes
Check-Build
if(!(Test-Path "$Temp/test.jks")){
 & "$Jdk/bin/keytool.exe" -genkeypair -keystore "$Temp/test.jks" -storepass android -keypass android -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 3650 -dname "CN=DermaBridge Test"
 Check-Build
}
& "$Tools/aapt.exe" package -f -M android/AndroidManifest.xml -S android/res -I $jar -F "$Temp/base.apk"
Check-Build
# Use ZIP APIs because aapt discards directories starting with an underscore (_next).
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip=[IO.Compression.ZipFile]::Open("$Temp/base.apk",'Update')
try {
 [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,"$Temp/dex/classes.dex","classes.dex")|Out-Null
 $root=(Resolve-Path out).Path
 foreach($file in Get-ChildItem out -File -Recurse){
  $entry='assets/'+$file.FullName.Substring($root.Length+1).Replace('\','/')
  [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$file.FullName,$entry)|Out-Null
 }
}finally{$zip.Dispose()}
& "$Tools/zipalign.exe" -f 4 "$Temp/base.apk" "$Temp/aligned.apk"
Check-Build
& "$Jdk/bin/java.exe" -jar "$Tools/lib/apksigner.jar" sign --ks "$Temp/test.jks" --ks-pass pass:android --out $Destination "$Temp/aligned.apk"
Check-Build
& "$Jdk/bin/java.exe" -jar "$Tools/lib/apksigner.jar" verify --verbose $Destination
Check-Build
& "$Tools/aapt.exe" dump badging $Destination | Select-Object -First 10
