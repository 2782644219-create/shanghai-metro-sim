// Shanghai rail route data snapshot, checked 2026-12-24.
// Ordered station sequences are transcribed from Amap's 2026 Shanghai metro network listing.
// Route options distinguish branch termini on Lines 5, 10 and 11. Line 4 runs as a loop.
// Inter-station distances below are gameplay estimates, not official surveyed distances.
const DATA_SOURCES = [
  { name: 'Amap Shanghai Metro map (2026 network listing)', url: 'https://ditu.amap.com/ssr/subway/shanghai-3100', checked: '2026-12-24', use: 'Line and branch inventory, station names, station order, endpoints' },
  { name: 'Hongkou District Government, updated Shanghai rail network map station-name changes', url: 'https://www.shhk.gov.cn/xwzx/002008/002008040/20240922/5bca6d54-4f4d-4a6f-b307-e93a5f31bd6f.html', checked: '2026-12-24', use: 'Cross-check of current official station names and map conventions' },
  { name: 'Shanghai Municipal Statistics, Shanghai overview 2025', url: 'https://tjj.sh.gov.cn/assets2021/img/shgl2025.pdf', checked: '2026-12-24', use: 'Network scope and independent system-level cross-check' }
];

const raw = [
 ['1','1号线','莘庄 ⇄ 富锦路','#E6002D','莘庄|外环路|莲花路|锦江乐园|上海南站|漕宝路|上海体育馆|徐家汇|衡山路|常熟路|陕西南路|一大会址·黄陂南路|人民广场|新闸路|汉中路|上海火车站|中山北路|延长路|上海马戏城|汶水路|彭浦新村|共康路|通河新村|呼兰路|共富新村|宝安公路|友谊西路|富锦路'],
 ['2','2号线','浦东1号2号航站楼 ⇄ 蟠祥路·国家会计学院','#8CC220','浦东1号2号航站楼|海天三路|远东大道|凌空路|川沙|华夏东路|创新中路|唐镇|广兰路|金科路|张江高科|龙阳路|世纪公园|上海科技馆|世纪大道|浦东南路|陆家嘴|南京东路|人民广场|南京西路|静安寺|江苏路|中山公园|娄山关路|威宁路|北新泾|淞虹路|虹桥2号航站楼|虹桥火车站|国家会展中心|蟠祥路·国家会计学院'],
 ['3','3号线','江杨北路 ⇄ 上海南站','#F6A800','江杨北路|铁力路|友谊路|宝杨路|水产路|淞滨路|张华浜|淞发路|长江南路|殷高西路|江湾镇|大柏树|赤峰路|虹口足球场|东宝兴路|宝山路|上海火车站|中潭路|镇坪路|曹杨路|金沙江路|中山公园|延安西路|虹桥路|宜山路|漕溪路|龙漕路|石龙路|上海南站'],
 ['4','4号线','宜山路 环线','#5C2D91','宜山路|虹桥路|延安西路|中山公园|金沙江路|曹杨路|镇坪路|中潭路|上海火车站|宝山路|海伦路|临平路|大连路|杨树浦路|浦东大道|世纪大道|向城路|蓝村路|塘桥|南浦大桥|西藏南路|鲁班路|大木桥路|东安路|上海体育场|上海体育馆'],
 ['5','5号线','莘庄 ⇄ 闵行开发区','#A05AA1','莘庄|春申路|银都路|颛桥|北桥|剑川路|东川路|金平路|华宁路|文井路|闵行开发区'],
 ['5','5号线','莘庄 ⇄ 奉贤新城','#A05AA1','莘庄|春申路|银都路|颛桥|北桥|剑川路|东川路|江川路|西渡|萧塘|奉浦大道|环城东路|望园路|金海湖|奉贤新城'],
 ['6','6号线','东方体育中心 ⇄ 港城路','#D40068','东方体育中心|灵岩南路|上南路|华夏西路|高青路|东明路|高科西路|临沂新村|上海儿童医学中心|蓝村路|浦电路|世纪大道|源深体育中心|民生路|北洋泾路|德平路|云山路|金桥路|博兴路|五莲路|巨峰路|东靖路|五洲大道|洲海路|外高桥保税区南|航津路|外高桥保税区北|港城路'],
 ['7','7号线','花木路 ⇄ 美兰湖','#F06A00','花木路|龙阳路|芳华路|锦绣路|杨高南路|高科西路|云台路|耀华路|长清路|后滩|龙华中路|东安路|肇嘉浜路|常熟路|静安寺|昌平路|长寿路|镇坪路|岚皋路|新村路|大华三路|行知路|大场镇|场中路|上大路|南陈路|上海大学|祁华路|顾村公园|刘行|潘广路|罗南新村|美兰湖'],
 ['8','8号线','沈杜公路 ⇄ 市光路','#009BCB','沈杜公路|联航路|江月路|浦江镇|芦恒路|凌兆新村|东方体育中心|杨思|成山路|耀华路|中华艺术宫|西藏南路|陆家浜路|老西门|大世界|人民广场|曲阜路|中兴路|西藏北路|虹口足球场|曲阳路|四平路|鞍山新村|江浦路|黄兴路|延吉中路|黄兴公园|翔殷路|嫩江路|市光路'],
 ['9','9号线','曹路 ⇄ 上海松江站','#78B52A','曹路|民雷路|顾唐路|金海路|金吉路|金桥|台儿庄路|蓝天路|芳甸路|杨高中路|世纪大道|商城路|小南门|陆家浜路|马当路|打浦桥|嘉善路|肇嘉浜路|徐家汇|宜山路|桂林路|漕河泾开发区|合川路|星中路|七宝|中春路|九亭|泗泾|佘山|洞泾|松江大学城|松江新城|松江体育中心|醉白池|上海松江站'],
 ['10','10号线','基隆路 ⇄ 航中路','#C6AFD4','基隆路|港城路|高桥|高桥西|双江路|国帆路|新江湾城|殷高东路|三门路|江湾体育场|五角场|国权路|同济大学|四平路|邮电新村|海伦路|四川北路|天潼路|南京东路|豫园|老西门|一大会址·新天地|陕西南路|上海图书馆|交通大学|虹桥路|宋园路|伊犁路|水城路|龙溪路|龙柏新村|紫藤路|航中路'],
 ['10','10号线','基隆路 ⇄ 虹桥火车站','#C6AFD4','基隆路|港城路|高桥|高桥西|双江路|国帆路|新江湾城|殷高东路|三门路|江湾体育场|五角场|国权路|同济大学|四平路|邮电新村|海伦路|四川北路|天潼路|南京东路|豫园|老西门|一大会址·新天地|陕西南路|上海图书馆|交通大学|虹桥路|宋园路|伊犁路|水城路|龙溪路|上海动物园|虹桥1号航站楼|虹桥2号航站楼|虹桥火车站'],
 ['11','11号线','嘉定北 ⇄ 迪士尼','#871E82','嘉定北|嘉定西|白银路|嘉定新城|马陆|陈翔公路|南翔|桃浦新村|武威路|祁连山路|李子园|上海西站|真如|枫桥路|曹杨路|隆德路|江苏路|交通大学|徐家汇|上海游泳馆|龙华|云锦路|龙耀路|东方体育中心|三林|三林东|浦三路|康恒路|御桥|罗山路|秀沿路|康新公路|迪士尼'],
 ['11','11号线','迪士尼 ⇄ 花桥','#871E82','迪士尼|康新公路|秀沿路|罗山路|御桥|康恒路|浦三路|三林东|三林|东方体育中心|龙耀路|云锦路|龙华|上海游泳馆|徐家汇|交通大学|江苏路|隆德路|曹杨路|枫桥路|真如|上海西站|李子园|祁连山路|武威路|桃浦新村|南翔|陈翔公路|马陆|嘉定新城|上海赛车场|昌吉东路|上海汽车城|安亭|兆丰路|光明路|花桥'],
 ['12','12号线','七莘路 ⇄ 金海路','#007C65','七莘路|虹莘路|顾戴路|东兰路|虹梅路|虹漕路|桂林公园|漕宝路|龙漕路|龙华|龙华中路|大木桥路|嘉善路|陕西南路|南京西路|汉中路|曲阜路|天潼路|国际客运中心|提篮桥|大连路|江浦公园|宁国路|隆昌路|爱国路|复兴岛|东陆路|巨峰路|杨高北路|金京路|申江路|金海路'],
 ['13','13号线','金运路 ⇄ 张江路','#E87722','金运路|金沙江西路|丰庄|祁连山南路|真北路|大渡河路|金沙江路|隆德路|武宁路|长寿路|江宁路|汉中路|自然博物馆|南京西路|淮海中路|一大会址·新天地|马当路|世博会博物馆|世博大道|长清路|成山路|东明路|华鹏路|下南路|北蔡|陈春路|莲溪路|华夏中路|中科路|学林路|张江路'],
 ['14','14号线','封浜 ⇄ 桂桥路','#687176','封浜|乐秀路|临洮路|嘉怡路|定边路|真新新村|真光路|铜川路|真如|中宁路|曹杨路|武宁路|武定路|静安寺|一大会址·黄陂南路|大世界|豫园|陆家嘴|浦东南路|浦东大道|源深路|昌邑路|歇浦路|云山路|蓝天路|黄杨路|云顺路|浦东足球场|金粤路|桂桥路'],
 ['15','15号线','顾村公园 ⇄ 紫竹高新区','#B28A00','顾村公园|锦秋路|丰翔路|南大路|祁安路|古浪路|武威东路|上海西站|铜川路|梅岭北路|大渡河路|长风公园|娄山关路|红宝石路|姚虹路|吴中路|桂林路|桂林公园|上海南站|华东理工大学|罗秀路|朱梅路|景洪路|虹梅南路|景西路|曙建路|双柏路|元江路|永德路|紫竹高新区'],
 ['16','16号线','龙阳路 ⇄ 滴水湖','#65B32E','龙阳路|华夏中路|罗山路|周浦东|鹤沙航城|航头东|新场|野生动物园|惠南|惠南东|书院|临港大道|滴水湖'],
 ['17','17号线','虹桥火车站 ⇄ 西岑','#00A6A6','虹桥火车站|国家会展中心|蟠龙路|徐盈路|徐泾北城|嘉松中路|赵巷|汇金路|青浦新城|漕盈路|淀山湖大道|朱家角|东方绿舟|西岑'],
 ['18','18号线','康文路 ⇄ 航头','#B6007A','康文路|呼兰路|爱辉路|长江西路|通南路|长江南路|殷高路|上海财经大学|复旦大学|国权路|抚顺路|江浦路|江浦公园|平凉路|丹阳路|昌邑路|民生路|杨高中路|迎春路|龙阳路|芳芯路|北中路|莲溪路|御桥|康桥|周浦|繁荣路|沈梅路|鹤涛路|下沙|航头'],
 ['M','磁浮线','浦东1号2号航站楼 ⇄ 龙阳路','#009DDC','浦东1号2号航站楼|龙阳路'],
 ['P','浦江线','沈杜公路 ⇄ 汇臻路','#B7D331','沈杜公路|三鲁公路|闵瑞路|浦航路|东城一路|汇臻路'],
 ['AIR','市域机场线','虹桥2号航站楼 ⇄ 浦东1号2号航站楼','#0072BC','虹桥2号航站楼|中春路|景洪路|三林南|康桥东|上海国际旅游度假区|浦东1号2号航站楼']
];

// Infer interchange names from repeated station names across selectable routes. Distances are
// deterministic gameplay estimates (roughly 0.7–2.1 km), deliberately labeled as such.
const routes = raw.map(([line, name, directionLabel, color, stationString], routeIndex) => {
  const names = stationString.split('|');
  const stations = names.map((stationName, index) => ({
    id: `${line}-${routeIndex}-${index}`, name: stationName,
    distanceFromPreviousKm: index === 0 ? 0 : Number((0.85 + ((routeIndex * 7 + index * 11) % 13) * 0.095).toFixed(2)),
  }));
  return { id: `${line}-${routeIndex}`, line, name, directionLabel, color, stations, circular: line === '4', distanceIsEstimate: true };
});

const occurrence = new Map();
for (const route of routes) for (const station of route.stations) occurrence.set(station.name, (occurrence.get(station.name) || 0) + 1);
const interchangeStations = [...occurrence].filter(([, count]) => count > 1).map(([name]) => name).sort((a,b) => a.localeCompare(b,'zh-CN'));
const routeTarget = typeof window !== "undefined" ? window : globalThis;
routeTarget.METRO_ROUTES = routes;
routeTarget.metroRoutes = routes;
routeTarget.DATA_SOURCES = DATA_SOURCES;
routeTarget.interchangeStations = interchangeStations;
if (typeof module !== 'undefined' && module.exports) module.exports = { routes, DATA_SOURCES, interchangeStations };
