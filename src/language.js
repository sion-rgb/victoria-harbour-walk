// Capture only static page copy. Dynamic controls redraw from the game state.
const strings={
 '語音導賞':'Audio guide',
 '按地圖選粵語或英文及字幕語言。按耳機收聽，CC 開關字幕，回轉箭嘴重播。':'Choose Cantonese, English and caption languages on the map. Tap headphones to listen, CC for captions or replay to hear the stop again.',
 '漫步與導賞':'Walk and audio guide',
 '自由行走':'Free walk',
 '英文導賞':'Audio guide',
 '按 G，WASD 移動，拖曳轉向':'G to start, WASD to move. Drag to turn.',
 '拖動左下搖桿移動，滑動畫面轉向':'Move with the joystick. Swipe to turn.',
 '返回導覽':'Guided walk',
 '再按自由行走鍵。選站亦可直接回到導覽線。':'Tap the walking icon again or choose a stop to rejoin the route.',
 '按耳機收聽沿途介紹，CC 可獨立開關中英字幕。按重播再聽本站。':'Tap the headphones to hear the English guide. CC toggles English and Chinese captions. Tap replay to hear this stop again.',
 '自由行走只限已開放的海旁步道。請繞過欄杆及設施，行到平地才擁抱或接吻。':'Explore the marked waterfront paths. Walk around railings and street furniture. Find level ground to hug or kiss.',
 '返回步道':'Reset position',
 "維港立體海濱，可拖曳環視和沿路步行":"3D harbour promenade. Drag to look around and walk along the waterfront.",
 "維港煙花":"Harbour fireworks",
 "維港漫步":"Harbour Walk",
 "地標捷徑":"Landmark shortcuts",
 "返回尖東海旁起點":"Back to Tsim Sha Tsui East",
 "尖東":"TST East",
 "麗晶酒店":"Regent",
 "星光大道":"Avenue of Stars",
 "文化中心":"Cultural Centre",
 "天星碼頭":"Star Ferry",
 "場景設定":"Scene settings",
 "時段":"Time of day",
 "日間":"Day",
 "黃昏":"Dusk",
 "夜晚":"Night",
 "聲音":"Sound",
 "播放配樂":"Play music",
 "配樂":"Music",
 "開啟海浪聲":"Turn on waves",
 "調校音量":"Adjust volume",
 "音量":"Volume",
 "配樂音量":"Music volume",
 "關閉":"Off",
 "海浪":"Waves",
 "海浪音量":"Wave volume",
 "全螢幕":"Full screen",
 "觀看角度及同行情侶":"Camera and couple",
 "跟隨兩人同行 (V)":"Follow the couple (V)",
 "第三身":"Follow",
 "從正面看兩人同行 (V)":"Face the couple (V)",
 "正面":"Front",
 "第一身導覽 (V)":"First-person tour (V)",
 "第一身":"First person",
 "換情侶":"Couple",
 "同行動作及煙花":"Couple actions and fireworks",
 "拖手同行":"Hold hands",
 "拖手":"Hands",
 "擁抱":"Hug",
 "擁抱或鬆開 (B)":"Hug or release (B)",
 "接吻":"Kiss",
 "擁抱接吻 (K)":"Kiss while hugging (K)",
 "原地觀賞維港煙花 (F)":"Watch fireworks here (F)",
 "煙花":"Fireworks",
 "選擇沿途景點":"Choose a stop",
 "步行":"Walk",
 "拖曳環視":"Drag to look around",
 "按住箭嘴步行　·　滑動環視":"Hold an arrow to walk · Swipe to look around",
 "自動漫步":"Auto walk",
 "步道位置":"Position on the walk",
 "在 Google 地圖開啟實景":"Open in Google Maps",
 "對照街景":"Street View",
 "操作說明":"How to walk",
 "回正視角":"Reset camera",
 "向前行":"Walk forward",
 "向後行":"Walk back",
 "漫步指南":"Walk guide",
 "前後步行":"Walk",
 "W / S　或　↑ / ↓":"W / S or ↑ / ↓",
 "按住上下箭嘴":"Hold an arrow",
 "切換視角":"Camera",
 "V　或　左上角視角鍵":"V or the camera buttons",
 "輕觸左上角視角鍵":"Tap a view at the top left",
 "C　或　左上角「換情侶」":"C or the Couple button",
 "輕觸「換情侶」":"Tap Couple",
 "拖手／擁抱":"Hands and hugs",
 "H 拖手　B 擁抱，再按鬆開":"H to hold hands, B to hug or let go",
 "輕觸動作，再按鬆開":"Tap an action again to let go",
 "擁抱接吻":"Kiss",
 "K 接吻，再按回到擁抱":"K to kiss, again to return to a hug",
 "按「接吻」，再按回到擁抱":"Tap Kiss again to return to a hug",
 "F 原地看煙花，沿途繼續放映":"F to watch fireworks as you walk",
 "任何地點可開關，邊行邊睇":"Tap Fireworks anywhere along the route",
 "環視四周":"Look around",
 "拖曳畫面　或　← / →":"Drag or use ← / →",
 "滑動畫面":"Swipe the scene",
 "自動漫步或暫停":"Walk or pause",
 "空白鍵　或　播放鍵":"Space or the play button",
 "輕觸播放鍵":"Tap the play button",
 "前往景點":"Change stop",
 "選擇地名或拖動進度條":"Choose a place or drag the progress bar",
 "配樂與海浪":"Music and waves",
 "按音符或波浪開關，按旁邊的箭嘴調校音量":"Toggle the note or wave icon. Open the arrow beside them to adjust volume.",
 "按指南針":"Tap the compass",
 "首次按「自動漫步」或選擇時段會播放配樂。日間、黃昏和夜晚各有一首樂曲，切換時段會自動換曲。手動關閉後，按音符可重新播放。":"Music starts when you first select Auto walk or a time of day. Each time has its own track. If you mute the music, tap the note to turn it back on.",
 "開場位於鐘樓旁的海濱觀景台，向前可沿樓梯前往碼頭。按左下地名可選擇全部 15 站，選「尖東海旁」可從頭出發。「第三身」從後方跟隨兩人，「正面」從前方看兩人同行，「第一身」會自動轉向沿途地標。拖曳可自由環視，按指南針回正。場景載入地政總署三維模型。窗燈、街燈、行人和車流均為模擬，沿途設施及水面效果經簡化。按地圖圖示可到 Google 查看附近實景或地圖。":"Start on the viewing deck near the Clock Tower and follow the stairs down to the pier. Tap the place name at the bottom left for all 15 stops. Choose Tsim Sha Tsui East to start at the eastern end. Follow looks over the couple’s shoulders, Front faces them, and First person turns towards each landmark. Drag to look around or tap the compass to reset. Buildings use 3D data from the Lands Department. Lights, traffic and pedestrians are simulated. Street furniture and water are simplified. Tap the map icon to compare the scene with Google Maps.",
 "三維地圖、實景照片與授權":"3D map, photography and licences",
 "三維地圖資料由香港特別行政區政府地政總署經":"The Lands Department of the Government of the Hong Kong SAR provides the 3D data through the",
 "空間數據共享平台":"Common Spatial Data Infrastructure Portal",
 "提供，取自可視化三維地圖（單體化模型），並按網頁顯示需要轉換及壓縮。政府及有關機構擁有資料的知識產權。":". The 3D Visualisation Map’s individual building models have been converted and compressed for this walk. Intellectual property rights remain with the Government and the relevant organisations.",
 "使用條款":"Terms of use",
 "港島遠景採用 Wikimedia Commons 全景照片，經取景、投影及色調處理。照片範圍以外的遠岸樓群和山景為模擬。衍生全景沿用各自的署名及相同方式分享授權。":"Views of Hong Kong Island use cropped, reprojected and colour-adjusted panoramas from Wikimedia Commons. Buildings and hills beyond the photographs are simulated. Adapted panoramas retain the respective attribution and share-alike licences.",
 "材質來自 Poly Haven，採用 CC0 授權。":"Materials from Poly Haven are available under CC0.",
 "三維地圖 © 香港特別行政區政府地政總署 · 空間數據共享平台":"3D map © Lands Department, Hong Kong SAR Government · CSDI",
 "正在準備海濱景色":"Preparing the waterfront",
 "重試":"Retry",
};
export const landmarks=['Tsim Sha Tsui East','Empire Centre','Tsim Sha Tsui Centre','Kowloon Shangri-La',
 'Rosewood Hong Kong','K11 MUSEA','Harbour Footbridge','Regent Hong Kong','Avenue of Stars',
 'Hong Kong Museum of Art','Hong Kong Space Museum','Hong Kong Cultural Centre','Tsim Sha Tsui Clock Tower',
 'Star Ferry Pier','Ferry Entrance'];
export let english=new URLSearchParams(location.search).get('lang')==='en';
export const tr=(zh,en)=>english?en:zh;
const elements=[],button=document.getElementById('language');
const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
for(let node=walker.nextNode();node;node=walker.nextNode()){
 if(node.parentElement.closest('script,style,svg'))continue;
 const key=node.data.trim();
 if(Object.prototype.hasOwnProperty.call(strings,key))elements.push([node,'data',node.data,node.data.replace(key,strings[key])]);
}
for(const el of document.querySelectorAll('[title],[aria-label]')){
 for(const attr of ['title','aria-label']){
  const node=el.getAttributeNode(attr);
  if(node&&Object.prototype.hasOwnProperty.call(strings,node.value))elements.push([node,'value',node.value,attr==='aria-label'&&node.value==='關閉'?'Close':strings[node.value]]);
 }
}
const title=document.title;
function apply(){
 document.documentElement.lang=tr('zh-HK','en');
 document.title=tr(title,'Victoria Harbour Walk · Star Ferry Pier and Tsim Sha Tsui East '+title.split(' ').at(-1));
 for(const [node,key,zh,en] of elements)node[key]=tr(zh,en);
 button.textContent=tr('EN','中');
 button.setAttribute('aria-label',button.title=tr('Switch to English','切換至繁體中文'));
 button.lang=tr('en','zh-HK');
}
apply();
button.onclick=()=>{
 english=!english;
 apply();
 const url=new URL(location.href);
 if(english)url.searchParams.set('lang','en');else url.searchParams.delete('lang');
 try{history.replaceState(history.state,'',url)}catch{/* Embedded file viewers may forbid this. */}
 document.dispatchEvent(new Event('walklanguage'));
};
