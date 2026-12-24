@echo off
cd /d "%~dp0"
set ERRO=0
if not exist "src\videos" mkdir "src\videos"
if not exist "src\imagens" mkdir "src\imagens"
if not exist "src\audio" mkdir "src\audio"
echo Baixando src\videos\stone-house.mp4
curl.exe -fL --retry 2 -o "src\videos\stone-house.mp4" "https://cdn.21st.dev/assets/mirror/01/017004afe0dc52afeb6159a3010f446361e896494c8637257e4e0d91092914ac.mp4" || set ERRO=1
echo Baixando src\videos\stone-house.webm
curl.exe -fL --retry 2 -o "src\videos\stone-house.webm" "https://cdn.21st.dev/assets/mirror/4c/4c594a34f2035ac399de31da4c17607a0f8a8600cad555451525ded5bb3f8a5c.webm" || set ERRO=1
echo Baixando src\imagens\stone-house-first.webp
curl.exe -fL --retry 2 -o "src\imagens\stone-house-first.webp" "https://cdn.21st.dev/assets/mirror/95/95c4186c76ab5d51e83e0c8ba312f095ef5d0e01e452a775752bd717fe8a4108.webp" || set ERRO=1
echo Baixando src\imagens\stone-house-poster.webp
curl.exe -fL --retry 2 -o "src\imagens\stone-house-poster.webp" "https://cdn.21st.dev/assets/mirror/5e/5e3468966ae011262943ae095525fd2c599d358d364644081cba993be3f6aaf1.webp" || set ERRO=1
echo Baixando src\imagens\stone-house-steps.webp
curl.exe -fL --retry 2 -o "src\imagens\stone-house-steps.webp" "https://cdn.21st.dev/assets/mirror/d0/d05fd26427cda1b18c53104b7cc0fb7ca1ef0f5bf0cd9d72ec764935bda71ec3.webp" || set ERRO=1
echo Baixando src\imagens\stone-house-living.webp
curl.exe -fL --retry 2 -o "src\imagens\stone-house-living.webp" "https://cdn.21st.dev/assets/mirror/4b/4b2b5e40828b5e0ac6f0fb1a22ea64c0f6bea75842fe9e236c134cb365171df7.webp" || set ERRO=1
echo Baixando src\imagens\stone-house-terrace.webp
curl.exe -fL --retry 2 -o "src\imagens\stone-house-terrace.webp" "https://cdn.21st.dev/assets/mirror/71/719598a3fcf6cb3f7eebe9dfa2fdeb86536775d56411fb997e8406e2034b9734.webp" || set ERRO=1
echo Baixando src\imagens\stone-house-pool.webp
curl.exe -fL --retry 2 -o "src\imagens\stone-house-pool.webp" "https://cdn.21st.dev/assets/mirror/cf/cfd49212284fdb853f85d5fcc480b65c05a5f89b60f4632d62b4675551a74029.webp" || set ERRO=1
echo Baixando src\audio\birds-far.mp3
curl.exe -fL --retry 2 -o "src\audio\birds-far.mp3" "https://cdn.21st.dev/assets/mirror/7a/7af382ed61b923aa25a9e8440ebb1612f78fc381113433a1584695442f67ee93.mp3" || set ERRO=1
echo Baixando src\audio\forest-dusk.mp3
curl.exe -fL --retry 2 -o "src\audio\forest-dusk.mp3" "https://cdn.21st.dev/assets/mirror/90/90742736a1d3cd3ae77a81769743c5b862bad466d4ec0d5b93382c9bffbccc8c.mp3" || set ERRO=1
echo Baixando src\audio\surf-far.mp3
curl.exe -fL --retry 2 -o "src\audio\surf-far.mp3" "https://cdn.21st.dev/assets/mirror/66/6681e5dfb057ab1909691b2e160fdc3d23814333816ac0ace7a4b69e6c68b610.mp3" || set ERRO=1
echo Baixando src\audio\pool-water.mp3
curl.exe -fL --retry 2 -o "src\audio\pool-water.mp3" "https://cdn.21st.dev/assets/mirror/60/6007a02e1f8e559126c9c8f86f06f63b3a2f57cd1c6dc6ad1a52c0241468892e.mp3" || set ERRO=1
echo Baixando src\audio\room-air.mp3
curl.exe -fL --retry 2 -o "src\audio\room-air.mp3" "https://cdn.21st.dev/assets/mirror/30/309081f512bb443e92c1296013146c579b45334d30ac70ad58e323823c95898f.mp3" || set ERRO=1
echo Baixando src\audio\bird-call-1.mp3
curl.exe -fL --retry 2 -o "src\audio\bird-call-1.mp3" "https://cdn.21st.dev/assets/mirror/1a/1aee8e33751c07a4b1d46d08c0955d4eb7f3f40e705c5caea0e8a8e16ea62518.mp3" || set ERRO=1
echo Baixando src\audio\bird-call-2.mp3
curl.exe -fL --retry 2 -o "src\audio\bird-call-2.mp3" "https://cdn.21st.dev/assets/mirror/d4/d4b6bf9be056f8e8516ab1a83c6d5bc733be7a885b83968484685935c32a0f1d.mp3" || set ERRO=1
echo Baixando src\audio\door-slide.mp3
curl.exe -fL --retry 2 -o "src\audio\door-slide.mp3" "https://cdn.21st.dev/assets/mirror/b6/b66c7b3c317c14bf0bb09be17ee7795b27e5d8b699270422e56204dbd101ec2b.mp3" || set ERRO=1
if "%ERRO%"=="1" (echo. & echo Alguns arquivos falharam. Veja as mensagens acima.) else (echo. & echo Tudo baixado na pasta src.)
pause
