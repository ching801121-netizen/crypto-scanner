// Crypto Sniper V11.30 GitHub 版 - GitHub Actions 用 - 邏輯跟 Scriptable V11.30 完全一樣
// 只差: 沒有 Pasteboard / Notification / Alert，改寫到 results/ 資料夾
// 核心: 吸籌完成 = 橫盤壓縮 + 量縮到乾 + 突破上沿 + 量增
// 出貨 = 高位放量不漲 + 跌破上沿 / 4h乖離過大 -> 離場 / 反手空
// V11.30 A2 放量吸籌 = 放量承接候選, 不是放量就等於吸籌: 壓縮 + 近3天均量>=前4天*1.2 + 放量期間價格守住 + 突破 + 量增 + OI明顯增加 + 主動買盤佔優 + 在EMA附近 + 無失敗突破, 缺一不進
// 不再用回測 20次擋你, 回測只當參考, 不當開關

const fs = require('fs');
const path = require('path');

function taipeiStamp(){
  const parts = new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).formatToParts(new Date());
  const o={}; for(const p of parts) o[p.type]=p.value;
  return `${o.year}-${o.month}-${o.day}_${o.hour}-${o.minute}-${o.second}`;
}
function saveResult(msg){
  const dir = path.join(__dirname, 'results');
  if(!fs.existsSync(dir)) fs.mkdirSync(dir,{recursive:true});
  const stamp = taipeiStamp();
  fs.writeFileSync(path.join(dir, `${stamp}.txt`), msg, 'utf8');
  fs.writeFileSync(path.join(dir, 'latest.txt'), msg, 'utf8');
  const sep = `\n\n========== ${stamp} ==========\n`;
  fs.appendFileSync(path.join(dir, 'all_scans.txt'), sep + msg + '\n', 'utf8');
  console.log(msg);
  console.log(`\n[已寫入 results/${stamp}.txt + results/latest.txt + results/all_scans.txt]`);
}

// V11.30: 真實倉位不用，ACCOUNT 不用填，倉位只顯示 0.33x / 0.10x
const CONFIG = {
  minVol24h: 100000, topN: 12, posX: 0.33, posSmall: 0.10
};
const C3_EMA_BELOW = -1.0; // V11.30: C3 負乖離門檻，-0.05% 這種小回踩不算結構破壞，測試起點 -1.0%
const C3_EMA_BELOW_MIN = -8.0; // V11.30: C3 負乖離下限，低於 -8% 代表已經跌太遠，不追空，降級成 C1/C2，不當 C3
const BLACKLIST = [
  "A", "AAL", "AAP", "AAPL", "AAPLx", "ABBV", "ABNB", "ABT", "ACB", "ACGL",
  "ACN", "ADBE", "ADI", "ADM", "ADP", "ADSK", "AEE", "AEP", "AES", "AFL",
  "AFRM", "AI", "AIG", "AIZ", "AJG", "AKAM", "ALB", "ALGN", "ALK", "ALL",
  "ALLE", "AMAT", "AMC", "AMCR", "AMD", "AME", "AMGN", "AMP", "AMT", "AMZN",
  "ANET", "ANSS", "ANT", "AON", "AOS", "APA", "APD", "APH", "APO", "APP",
  "APTV", "ARE", "ARKB", "ARKG", "ARKK", "ARM", "ASML", "ASTS", "ATVI", "AVB",
  "AVGO", "AVY", "AWK", "AXON", "AXP", "AZN", "AZO", "BA", "BAC", "BALL",
  "BAM", "BARK", "BAX", "BB", "BBAI", "BBY", "BDX", "BEN", "BG", "BIDU",
  "BIIB", "BIO", "BITB", "BITO", "BK", "BKNG", "BKR", "BLK", "BMY", "BR",
  "BRL", "BROADCOM", "BRRR", "BSX", "BTC", "BTCO", "BTCW", "BWA", "BX", "BXP",
  "BZ", "C", "CAG", "CAH", "CARR", "CAT", "CB", "CBOE", "CBRE", "CCI",
  "CCJ", "CCL", "CDNS", "CEG", "CF", "CFG", "CGC", "CHD", "CHRW", "CHTR",
  "CI", "CINF", "CL", "CLOV", "CLX", "CMA", "CMCSA", "CME", "CMG", "CMI",
  "CMS", "CNC", "CNP", "COF", "COIN", "CONL", "COP", "COST", "CPAY", "CPB",
  "CPRT", "CPT", "CRM", "CRON", "CRWD", "CSCO", "CSX", "CTAS", "CTLT", "CTRA",
  "CTSH", "CTVA", "CVS", "CVX", "CZR", "D", "DAL", "DASH", "DD", "DDOG",
  "DE", "DELL", "DFS", "DG", "DGX", "DHI", "DHR", "DIA", "DIS", "DJT",
  "DKNG", "DLR", "DLTR", "DNA", "DNN", "DOV", "DOW", "DPZ", "DRAM", "DRI",
  "DTE", "DUK", "DVA", "DVN", "DXC", "DXCM", "EA", "EBAY", "ECL", "ED",
  "EFX", "EIX", "EL", "ELV", "EMR", "ENPH", "EOG", "EPAM", "EQIX", "EQR",
  "EQT", "ES", "ESS", "ETH", "ETHA", "ETHE", "ETN", "ETR", "ETSY", "EVAA",
  "EVRG", "EW", "EXC", "EXPD", "EXPE", "EXPR", "EXR", "EZBC", "F", "FANG",
  "FAST", "FBTC", "FCX", "FDS", "FDX", "FE", "FF", "FFIV", "FI", "FICO",
  "FIS", "FITB", "FLT", "FMC", "FOX", "FOXA", "FOXCONN", "FRT", "FSLR", "FTNT",
  "FTV", "FWDI", "GBTC", "GBTCUSDT", "GD", "GE", "GEHC", "GEV", "GFS", "GILD",
  "GIS", "GL", "GLMR", "GLW", "GM", "GME", "GNRC", "GNS", "GOLD", "GOOG",
  "GOOGL", "GPC", "GPN", "GRMN", "GS", "GTLB", "GWW", "HAL", "HAS", "HBAN",
  "HCA", "HD", "HEI", "HES", "HIG", "HII", "HLT", "HODL", "HOLX", "HON",
  "HOOD", "HPE", "HPQ", "HRL", "HSIC", "HST", "HSY", "HUBB", "HUM", "HWM",
  "HYUNDAI", "HYUNDAIMOTOR", "IBIT", "IBM", "ICE", "IDXX", "IEX", "IFF", "ILMN", "INCY",
  "INFO", "INTC", "INTU", "INVH", "IONQ", "IP", "IPG", "IR", "IRM", "ISRG",
  "IT", "ITW", "IVZ", "IWM", "J", "JBHT", "JBL", "JCI", "JNJ", "JNPR",
  "JPM", "JWN", "K", "KDP", "KEY", "KEYS", "KHC", "KIM", "KLAC", "KMB",
  "KMI", "KMX", "KO", "KODEX", "KODEX200", "KORU", "KOSS", "KR", "KSS", "L",
  "LCID", "LDOS", "LEG", "LEN", "LEU", "LH", "LHX", "LI", "LII", "LIN",
  "LKQ", "LLY", "LMT", "LNC", "LNT", "LOW", "LRCX", "LULU", "LUMN", "LUNR",
  "LUV", "LYB", "LYV", "MA", "MAA", "MAR", "MARA", "MAS", "MAT", "MCD",
  "MCHP", "MCK", "MCO", "MDB", "MDLZ", "MDT", "MELI", "MET", "META", "MGM",
  "MHK", "MICRON", "MICROSTRATEGY", "MIRA", "MKC", "MKTX", "MMC", "MMM", "MNST", "MO",
  "MOS", "MOVR", "MPC", "MPWR", "MRK", "MRNA", "MRO", "MRVL", "MS", "MSFT",
  "MSI", "MSTR", "MTB", "MTCH", "MTD", "MU", "MUU", "NATGAS", "NBIS", "NCLH",
  "NDAQ", "NDSN", "NEBIUS", "NEE", "NEM", "NES", "NFLX", "NGAS", "NI", "NIO",
  "NKE", "NNE", "NOC", "NOW", "NRG", "NSC", "NTAP", "NTRS", "NVDA", "NVDAx",
  "NVR", "NWS", "NWSA", "NXE", "NXPI", "O", "ODFL", "OIL", "OKE", "OKLO",
  "OKLOUSDT", "OKTA", "OMC", "ON", "OPEN", "OPENDOOR", "ORCL", "ORLY", "OXY", "PANW",
  "PARA", "PATH", "PAXG", "PAXGUSDT", "PAYC", "PAYP", "PAYX", "PBI", "PCAR", "PCH",
  "PDD", "PEAK", "PEG", "PEP", "PFE", "PFG", "PG", "PGR", "PH", "PHM",
  "PKG", "PKI", "PLD", "PLTR", "PM", "PNC", "PNR", "POOL", "PPG", "PPL",
  "PRGO", "PRU", "PSA", "PSX", "PTC", "PVH", "PWR", "PYPL", "QBTS", "QCOM",
  "QQQ", "QRVO", "QUBT", "RBLX", "RCL", "REGN", "RF", "RGTI", "RHI", "RIVN",
  "RJF", "RKLB", "RL", "RMD", "ROK", "ROL", "ROP", "ROST", "RSG", "RTX",
  "SAMSUNG", "SBAC", "SBUX", "SCHW", "SEE", "SHW", "SILVER", "SJM", "SKHY", "SKHYNIX",
  "SKYAI1", "SLB", "SMCI", "SMR", "SNA", "SNDK", "SNDL", "SNPS", "SNXX", "SO",
  "SOFI", "SOL", "SOUN", "SOXL", "SOXS", "SPCX", "SPG", "SPGI", "SPY", "SQQQ",
  "SRE", "STE", "STRN", "STT", "STX", "STZ", "SWK", "SWKS", "SYF", "SYK",
  "SYY", "T", "TAP", "TDG", "TDY", "TEAM", "TEL", "TER", "TFC", "TFX",
  "TGT", "THC", "TLRY", "TMUS", "TPR", "TQQQ", "TRMB", "TRV", "TSLA", "TSLAx",
  "TSN", "TT", "TTWO", "TXN", "TXT", "TYL", "U", "UA", "UAA", "UAL",
  "UBER", "UDR", "UEC", "UHS", "ULTA", "UNH", "UNM", "UNP", "UPS", "UPST",
  "URI", "USB", "USDBRL", "UUUU", "V", "VFC", "VLO", "VMC", "VNO", "VOO",
  "VRSK", "VRSN", "VRTX", "VTI", "VTR", "VZ", "WAB", "WAT", "WBA", "WBD",
  "WDAY", "WDC", "WEC", "WELL", "WFC", "WHR", "WISH", "WM", "WMB", "WMT",
  "WRB", "WST", "WU", "WY", "WYNN", "X", "XAG", "XAU", "XAUT", "XAUTUSDT",
  "XAUUSDT", "XCU", "XEL", "XLB", "XLC", "XLE", "XLF", "XLI", "XLK", "XLP",
  "XLRE", "XLU", "XLV", "XLY", "XOM", "XPEV", "XPT", "XRAY", "XYL", "YUM",
  "ZBH", "ZBRA", "ZCSH", "ZHIPU", "ZION", "ZS", "ZTS"
]; // V11.30: 全美股+ETF, 補 SMR 等小盤美股 // V11.30: 全美股+ETF黑名單, 補 ZCSH 等 ETF 衍生品 // V11.30: 全美股黑名單, S&P500+Nasdaq100+道瓊+ETF, 撞代號的幣一律不掃 // V11.12: PAXG/XAUT/DGX 是黃金代幣，跟 XAU/GOLD 一樣不掃;
const SPOT_ALIAS = {"1000PEPE": "PEPE", "1000SHIB": "SHIB", "1000BONK": "BONK", "1000FLOKI": "FLOKI"}; // V11.12: 1000 前綴合約，現貨是去掉 1000 的那個，不要直接判無現貨
// V11.30: 不追蹤任何持倉

async function fetchJSON(url){
  try{
    const ctrl = new AbortController();
    const t = setTimeout(()=>ctrl.abort(), 15000);
    const r = await fetch(url, {signal: ctrl.signal, headers:{'User-Agent':'Mozilla/5.0'}});
    clearTimeout(t);
    if(!r.ok) return null;
    return await r.json();
  }catch(e){ return null; }
}
function fmt(n){ if(n>=100) return n.toFixed(2); if(n>=1) return n.toFixed(4); if(n>=0.01) return n.toFixed(5); return n.toFixed(6); }

async function analyzeWhale(base, binSym){
  // 3天 K: 看壓縮
  let d1raw = await fetchJSON(`https://fapi.binance.com/fapi/v1/klines?symbol=${binSym}&interval=1d&limit=8`);
  let d1 = d1raw ? d1raw.slice(0,-1) : null; // V11.12: 排除未收盤日線
  if(!d1||d1.length<7) return null;
  let d3 = d1.slice(4);
  let hi3 = Math.max(...d3.map(k=>parseFloat(k[2]))), lo3 = Math.min(...d3.map(k=>parseFloat(k[3])));
  if(!Number.isFinite(hi3) || !Number.isFinite(lo3) || lo3<=0) return null;
  let range3 = (hi3-lo3)/lo3*100;
  let vols = d1.map(k=>parseFloat(k[5]));
  if(!vols.every(v=>Number.isFinite(v))) return null;
  let avgLast3 = (vols[4]+vols[5]+vols[6])/3; let avgPrev4 = (vols[0]+vols[1]+vols[2]+vols[3])/4; let volDry = avgLast3 < avgPrev4*0.8 && vols[6] < avgPrev4*1.0;
  let volRatio = avgPrev4>0 ? avgLast3/avgPrev4 : 0; let volExpand = avgPrev4>0 && avgLast3 >= avgPrev4*1.2;
  let lowsD = d1.map(k=>parseFloat(k[3])); let closesD = d1.map(k=>parseFloat(k[4])); let opensD = d1.map(k=>parseFloat(k[1])); let loPrev4 = Math.min(...lowsD.slice(0,4)); let midHeld = closesD[5] >= closesD[4]*0.98; let volDayNotDump /* V11.30: 門檻 1.5->1.2，跟 volExpand 一致 */ = [4,5,6].every(i=>{ if(!(Number.isFinite(vols[i]) && Number.isFinite(avgPrev4) && avgPrev4>0)) return false; if(vols[i] >= avgPrev4*1.2){ return Number.isFinite(opensD[i]) && opensD[i]>0 && closesD[i] >= opensD[i]*0.98; } return true; }); let priceHeld = Number.isFinite(loPrev4) && loPrev4>0 && closesD.every(v=>Number.isFinite(v)) && lo3 >= loPrev4*0.98 && closesD[6] >= closesD[4]*0.98 && midHeld && volDayNotDump /* V11.30: 門檻 1.5->1.2，跟 volExpand 一致 */; // V11.30: priceHeld 加中間日檢查 (第2天收盤也不能比第1天低超過2%) + 放量日檢查 (單日量>=前4天均量*1.5 且收盤比開盤低超過2% 就不算守住)，抓你說的第1天漲、第2天大量收低、第3天反彈這種假承接，仍只是初步篩選，不是已確認吸籌，不放寬
  // 15m: 看突破 - V11.12: API 失敗直接 return null，停止分析該幣，不當成「還沒吸完」或正常訊號
  let m15 = await fetchJSON(`https://fapi.binance.com/fapi/v1/klines?symbol=${binSym}&interval=15m&limit=40`);
  if(!Array.isArray(m15) || m15.length < 24) return null;
  let breakUp=false, breakDown=false, volSurge=false, distToHigh=999, distToLow=999;
  let lastClose=0;
  if(true){
    // V11.12 FIX: 排除未收盤 K 線, 前 20 根的最高/最低不能包含要判斷的那 2 根, 不然永遠 false
    let closed = m15.slice(0,-1); // 去掉未收盤的最後一根
    let lastTwo = closed.slice(-2);
    let previous = closed.slice(-22,-2); // 前 20 根, 不含 lastTwo
    let hi15 = Math.max(...previous.map(k=>parseFloat(k[2]))); // 用 High, 不是 Close
    let lo15 = Math.min(...previous.map(k=>parseFloat(k[3]))); // 用 Low
    let closesC = closed.map(k=>parseFloat(k[4])), vols15 = closed.map(k=>parseFloat(k[5]));
    // V11.12: 價格、量必須是有效數字，不然也 return null，不能只看陣列長度
    if(!closesC.every(v=>Number.isFinite(v)) || !vols15.every(v=>Number.isFinite(v))) return null;
    if(!Number.isFinite(hi15) || !Number.isFinite(lo15)) return null;
    lastClose = closesC[closesC.length-1];
    if(!Number.isFinite(lastClose)) return null;
    breakUp = lastTwo.length===2 && lastTwo.every(k=>parseFloat(k[4])>hi15);
    breakDown = lastTwo.length===2 && lastTwo.every(k=>parseFloat(k[4])<lo15);
    let vEarly = vols15.slice(-8,-2).reduce((a,b)=>a+b,0)/6, vLate = vols15.slice(-2).reduce((a,b)=>a+b,0)/2;
    volSurge = vEarly>0 && vLate/vEarly>1.5;
    distToHigh=(lastClose-hi3)/hi3*100;
    distToLow=(lastClose-lo3)/lo3*100;
  }
  // 4h: 看乖離, 吸完要在 EMA 附近, 出貨會乖離過大 - V11.12: 4h 失敗直接 return null，distToEMA=999 絕對不能留下來被當成 >=8 誤判 C3
  let h4raw = await fetchJSON(`https://fapi.binance.com/fapi/v1/klines?symbol=${binSym}&interval=4h&limit=51`);
  if(!Array.isArray(h4raw) || h4raw.length < 21) return null;
  let h4 = h4raw.slice(0,-1); // V11.12: 排除未收盤 4H
  if(h4.length < 20) return null;
  let distToEMA=999;
  { let closes=h4.map(k=>parseFloat(k[4])); if(!closes.every(v=>Number.isFinite(v))) return null; let k=2/21; let ema=closes.slice(0,20).reduce((a,b)=>a+b,0)/20; for(let i=20;i<closes.length;i++) ema=closes[i]*k+ema*(1-k); distToEMA=(closes[closes.length-1]-ema)/ema*100; if(!Number.isFinite(distToEMA)) return null; }
  // 出貨訊號: 高位放量不漲
  let distFail = distToHigh> -1 && distToHigh < 2 && !breakUp && volSurge; // V11.12: 這只是「接近高點 + 放量 + 沒突破」，不是真正的放量不漲，C1 警戒用，不單獨當反手空依據，進 C3 還要同時有 breakDown
  let isAccumDone = range3<15 && volDry && breakUp && volSurge && distToEMA>=-3 && distToEMA<=3; // 壓縮+量乾+突破+量增+在EMA附近 = 吸完要拉
  let hasBreakdown = breakDown && volSurge; let isDist = (distToEMA>=12 && breakDown) || distFail || hasBreakdown; // V11.12: C3 收緊，乖離 0~8% 還在 EMA 上方時不直接空，降級成 C2
  return {range3, volDry, volExpand, volRatio, priceHeld, breakUp, breakDown, volSurge, distToHigh, distToLow, distToEMA, isAccumDone, isDist, lastClose, hi3, lo3, distFail, hasBreakdown, confirmClose: lastClose}; // V11.12: confirmClose=最後一根已收盤15m收盤價，lastClose 就是它
}


// V11.12: OI 趨勢 + 主動買賣 + 資金費率, GPT 建議必須加的
async function getFlow(binSym){
  try{
    let oi = await fetchJSON(`https://fapi.binance.com/futures/data/openInterestHist?symbol=${binSym}&period=1h&limit=25`);
    let oiUp = false, oiChg = null, oiAvailable = false; // V11.12 FIX 3: OI 缺失不顯示 0%
    // V11.12: oiUp = OI 明顯增加 (>2% 才算)，!oiUp = 沒有明顯增加，不是沒增加。+0.3% 是小幅增加，+1.9% 還是不算 oiUp，+2.1% 才算
    if(oi && oi.length>=25){ let o0=parseFloat(oi[0].sumOpenInterest), o1=parseFloat(oi[oi.length-1].sumOpenInterest); if(o0>0 && o1>0 && Number.isFinite(o0) && Number.isFinite(o1)){ oiChg=(o1-o0)/o0*100; oiUp = oiChg>2; oiAvailable = true; } } // V11.30 FIX: OI 兩端都要 >0 且有限
    let taker = await fetchJSON(`https://fapi.binance.com/futures/data/takerlongshortRatio?symbol=${binSym}&period=15m&limit=8`); // V11.12 FIX: 官方路徑是 takerlongshortRatio，不是 takerBuySellVol，之前網址錯所以全部缺失
    let buyDom = false, takerRatio = null, takerAvailable = false, takerSource = "缺失"; let takerDebug = "無Taker時間戳"; // V11.30: 除錯用，只顯示，不改進場條件
    // V11.12: 必須滿 4 筆才算完整近 1 小時，2 筆 / 3 筆只能交給 aggTrades 備援，不能標近 1 小時，也不能觸發 C2
    if(taker && taker.length>=4){
      let b=0,s=0, ok=true;
      let last4 = taker.slice(-4);
      let tsArr = last4.map(t=>Number(t.timestamp));
      let tsOk = tsArr.every(v=>Number.isFinite(v)) && tsArr[1]-tsArr[0]>=840000 && tsArr[1]-tsArr[0]<=960000 && tsArr[2]-tsArr[1]>=840000 && tsArr[2]-tsArr[1]<=960000 && tsArr[3]-tsArr[2]>=840000 && tsArr[3]-tsArr[2]<=960000 && (Date.now()-tsArr[3])>=0 && (Date.now()-tsArr[3])<=30*60*1000;
      takerDebug = `間隔${((tsArr[1]-tsArr[0])/60000).toFixed(1)}/${((tsArr[2]-tsArr[1])/60000).toFixed(1)}/${((tsArr[3]-tsArr[2])/60000).toFixed(1)}m, 最新${((Date.now()-tsArr[3])/60000).toFixed(0)}m前${tsOk?'':', 不連續/不新'}`; if(!tsOk){ ok=false; } // V11.30: Taker 除錯，只顯示，不改進場條件 // V11.30: Taker 時間連續性，4筆必須是連續 15m (間隔 14-16 分) 且最後一筆在 30 分鐘內，否則不標近1小時，交給 aggTrades 備援，不觸發 A2/C2
      for(let t of last4){ if(!ok) break; // V11.12: 每筆是15m，4筆=近1小時，不是單一15m
        let bvRaw = (t.buyVol!=null ? t.buyVol : (t.buyVolume!=null ? t.buyVolume : t.takerBuyVol));
        let svRaw = (t.sellVol!=null ? t.sellVol : (t.sellVolume!=null ? t.sellVolume : t.takerSellVol));
        let bv = parseFloat(bvRaw), sv = parseFloat(svRaw);
        if(!Number.isFinite(bv)||!Number.isFinite(sv)||bv<0||sv<0){ ok=false; break; } // V11.30 FIX: Taker 成交量不能負數，負數就整組作廢交給備援 // V11.12: 不是有效數字就整組作廢，交給備援
        b+=bv; s+=sv;
      }
      if(ok && (b+s)>0){ takerRatio = (b-s)/(b+s)*100; buyDom = takerRatio>5; takerAvailable = true; takerSource = "近1小時"; }
    }
    if(!takerAvailable){
      // V11.12: takerlongshortRatio 仍缺失時，改用 aggTrades 現算，m=false=主動買，m=true=主動賣
      try{
        let trades = await fetchJSON(`https://fapi.binance.com/fapi/v1/aggTrades?symbol=${binSym}&limit=100`);
        if(trades && trades.length>=20){
          let b2=0,s2=0;
          for(let tr of trades){ let q=parseFloat(tr.q); if(isNaN(q)) continue; if(tr.m){ s2+=q; } else { b2+=q; } }
          if((b2+s2)>0){ takerRatio = (b2-s2)/(b2+s2)*100; buyDom = takerRatio>5; takerAvailable = true; takerSource = "最近100筆"; } // V11.12: aggTrades 只是即時參考，不是 15m
        }
      }catch(e2){}
    }
    return {oiUp, oiChg, buyDom, takerRatio, takerAvailable, oiAvailable, takerSource, takerDebug};
  }catch(e){ return {oiUp:false, oiChg:null, buyDom:false, takerRatio:null, takerAvailable:false, oiAvailable:false, takerSource:"缺失", takerDebug:"Taker抓取失敗"}; }
}
async function getLivePrice(binSym){ try{ let r=await fetchJSON(`https://fapi.binance.com/fapi/v1/ticker/price?symbol=${binSym}`); let p=r ? parseFloat(r.price) : NaN; return (Number.isFinite(p) && p>0) ? p : null; }catch(e){ return null; } } // V11.30 FIX: 即時價必須 >0
function posTxt(isSmall){ return isSmall ? CONFIG.posSmall.toFixed(2)+'x' : CONFIG.posX.toFixed(2)+'x'; } // V11.12: 讀 CONFIG

async function getFutures(){
  let out=[]; let tickers=await fetchJSON("https://fapi.binance.com/fapi/v1/ticker/24hr"); let validTickers = Array.isArray(tickers) ? tickers.filter(t=> t && typeof t.symbol==="string" && t.symbol.endsWith("USDT") && Number.isFinite(Number(t.quoteVolume)) && Number(t.quoteVolume)>=0 && Number.isFinite(Number(t.lastPrice)) && Number(t.lastPrice)>0 && Number.isFinite(Number(t.priceChangePercent))) : []; let futAvailable = validTickers.length>0; // V11.30 FIX: 補 priceChangePercent 有效性，NaN 漲跌幅會污染 B 判斷 + smallQuiet 排序，不進候選池
  let funding=await fetchJSON("https://fapi.binance.com/fapi/v1/premiumIndex"); let fMap={}; if(funding) for(let f of funding){ let rate=Number(f.lastFundingRate); if(f.lastFundingRate!=null && f.lastFundingRate!=="" && Number.isFinite(rate)){ fMap[f.symbol]=rate; } } // V11.30 FIX: funding 驗有限數字，不顯示 NaN%
  for(let t of validTickers){ if(!t.symbol.endsWith("USDT")) continue; let base=t.symbol.replace("USDT",""); if(BLACKLIST.includes(base)) continue; let vol=parseFloat(t.quoteVolume||0); if(vol<CONFIG.minVol24h) continue; out.push({base, binSym:t.symbol, price:parseFloat(t.lastPrice||0), change24h:parseFloat(t.priceChangePercent||0), vol24h:vol, funding:(Object.prototype.hasOwnProperty.call(fMap,t.symbol) ? fMap[t.symbol] : null)}); } // V11.30: 只走 validTickers
  return {list: out, available: futAvailable};
}
async function getSpotMap(){ let map={}; let b=await fetchJSON("https://api.binance.com/api/v3/ticker/24hr"); if(!Array.isArray(b) || b.length===0){ return {map, available:false}; } for(let t of b){ if(!t || typeof t.symbol!=="string") continue; if(!t.symbol.endsWith("USDT")) continue; let base=t.symbol.replace("USDT",""); let price=parseFloat(t.lastPrice); let change=parseFloat(t.priceChangePercent); if(!base || BLACKLIST.includes(base)) continue; if(!Number.isFinite(price) || price<=0) continue; map[base]={spotPrice:price, spotChange: Number.isFinite(change) ? change : 0}; } return {map, available: Object.keys(map).length>0}; } // V11.30 FIX: 現貨價必須有效數字且>0，否則不進 map，不誤認有現貨

async function main(){
  let [futResult, spotResult]=await Promise.all([getFutures(), getSpotMap()]); let spotMap = spotResult.map; let fut = futResult.list;
  if(!futResult.available){
    let failMsg=`🔥 ${new Date().toLocaleString("zh-TW",{timeZone:"Asia/Taipei"})} | V11.30 莊吸籌完成版\n⚠️掃描失敗，不能判斷\n合約行情 API 失敗，候選池是空的，這不是「今晚沒訊號」，不要當成空倉結論\n請稍後再跑一次`;
    saveResult(failMsg);
    return;
    return;
  }
  let futLiquid=fut.filter(c=>c.vol24h>=CONFIG.minVol24h);
  // 候選: 不再只看漲跌幅前12, 要看壓縮中的幣, 所以取量大的 12 個
  let topVol=futLiquid.filter(c=>c.vol24h>=1000000).sort((a,b)=>b.vol24h-a.vol24h).slice(0,5);
  let smallCoins=futLiquid.filter(c=>c.vol24h>=100000 && c.vol24h<1000000).sort((a,b)=>b.vol24h-a.vol24h).slice(0,5);
  let smallQuiet=futLiquid.filter(c=>c.vol24h<1000000 && c.change24h>=-2 && c.change24h<=2).sort((a,b)=>b.vol24h-a.vol24h).slice(0,10); // V11.12: 安靜幣只留小幣，大幣不搶名額
  let seen2=new Set(); let cands=[];
  function addUnique(list, maxCount){ for(let c of list){ if(cands.length>=maxCount) break; if(!seen2.has(c.base)){ seen2.add(c.base); cands.push(c); } } }
  addUnique(topVol, 5);
  addUnique(smallCoins, 10);
  let quietOnly = smallQuiet.filter(c=>!seen2.has(c.base));
  addUnique(quietOnly, 12);
  if(cands.length < CONFIG.topN){ let remaining = futLiquid.slice().sort((a,b)=>b.vol24h-a.vol24h); addUnique(remaining, CONFIG.topN); }
  cands = cands.slice(0, CONFIG.topN);
  let now=new Date().toLocaleString("zh-TW",{timeZone:"Asia/Taipei"});
  let msg=`🔥 ${now} | V11.30 莊吸籌完成版\n--- 三模式掃描 ---\n`;
  let foundEntry=false; // V11.30 FIX 1: 只有 A/B/C3 報價+偏離都通過才算找到進場訊號
  let foundWarn=false; // V11.30 FIX 1: C1/C2 只算警示，不混進進場訊號
  let analyzedCount=0; // V11.30 FIX: 有效分析數，全部缺失時不能說沒訊號
  let missingCount=0; // V11.30 FIX: 資料缺失數
  for(let c of cands){
    let a=null; try{a=await analyzeWhale(c.base,c.binSym);}catch(e){a=null;}
    if(!a){ missingCount++; msg+=`⚪觀望 ${c.base}/USDT | 資料缺失，停止分析該幣，不當成正常訊號\n`; continue; }
    analyzedCount++;
    let flowAll = await getFlow(c.binSym); // V11.12: Flow 全候選掃描，A/B/C 都用
    let fundAll = (c.funding!=null ? (c.funding*100).toFixed(4)+'%' : '資金費率缺失⚠️');
    let oiTxt = flowAll.oiAvailable ? `OI(24h)${flowAll.oiChg>=0?"+":""}${flowAll.oiChg.toFixed(1)}%${flowAll.oiUp?"↑":""}` : `OI資料缺失⚠️`; // V11.30 FIX: OI 取 25 筆 x 1h = 約 24h 變化，不是最近 1h，顯示寫清楚，不改判斷
    // V11.30 FIX 2: taker 顯示按來源分開寫，近1h 就是近1h，最近100筆就是最近100筆，不混寫
    let takerTxt = `主動買賣資料缺失⚠️`;
    if(flowAll.takerAvailable && flowAll.takerSource==="最近100筆"){ takerTxt = `主動買賣(最近100筆)${flowAll.takerRatio.toFixed(0)}%${flowAll.buyDom?'✅':''}[${flowAll.takerDebug||""}]`; }
    else if(flowAll.takerAvailable){ takerTxt = `主動買賣(近1h)${flowAll.takerRatio.toFixed(0)}%${flowAll.buyDom?'✅':''}[${flowAll.takerDebug||""}]`; } // V11.30: Taker 除錯顯示間隔+新鮮度，只顯示，不改進場條件
    let flowTxtAll = `${oiTxt} | ${takerTxt} | 資金費率${fundAll}`;
    let isSecondWave = c.change24h>8 && a.range3<25 && a.breakUp && a.volSurge && a.distToEMA>-2 && a.distToEMA<12;
    let isVolExpandAccum = a.range3<15 && a.volExpand && a.priceHeld && a.breakUp && a.volSurge && a.distToEMA>=-3 && a.distToEMA<=3 && flowAll.oiAvailable && flowAll.oiUp && flowAll.takerAvailable && flowAll.takerSource==="近1小時" && flowAll.takerRatio>5; // V11.12: B 獨立，不用先符合 A
    let spotBase = SPOT_ALIAS[c.base] || c.base; let spot=spotMap[spotBase]; let spotTxt=spot?`現貨 ${fmt(spot.spotPrice)} ${spot.spotChange.toFixed(2)}%`:(spotResult.available ? `現貨: 無現貨` : `現貨資料無法確認⚠️`); let isSmall = c.vol24h<1000000; let smallTag = isSmall ? ` [小幣⚠️量${(c.vol24h/1000).toFixed(0)}k, 倉位降到0.10x]` : ``;
    let isSmallSpotBlocked = c.vol24h<1000000 && (!spotResult.available || !spot); // V11.30 FIX: spot API fail also blocks, only with spot can enter
    // V11.12 FIX 2: A/B 都要擋無現貨小幣
    if((a.isAccumDone || isSecondWave || isVolExpandAccum) && isSmallSpotBlocked){ let spotBlockReason = !spotResult.available ? "現貨 API 失敗，無法確認是否有現貨" : "確認無現貨"; let volTxtSmall = a.volDry ? "量縮到乾 ✅" : (a.volExpand ? ((a.range3<15 && a.priceHeld) ? "壓縮區放量承接" : (a.priceHeld ? "放量但區間未壓縮" : "放量但未確認承接")) : "量尚未縮乾"); /* V11.30: 只改顯示，不改進場條件 */ msg+=`⚪小幣暫停進場 ${c.base}/USDT | ${spotBlockReason} | 壓縮 ${a.range3.toFixed(1)}% | ${volTxtSmall} | 只觀察，不開倉\n`; continue; } // V11.30 FIX: with spot only, no spot / cannot confirm both only observe
    if(a.isAccumDone || isSecondWave || isVolExpandAccum){
      // V11.30 FIX 1: A/B 的 foundEntry 移到報價與偏離檢查通過之後，報價缺失/偏離>1% 不算找到
      let mode = isSecondWave ? 'B漲幅榜二波' : (isVolExpandAccum ? 'A2放量吸籌' : 'A吸籌完成');
      let liveP = await getLivePrice(c.binSym);
      if(liveP==null){ msg+=`⚪${mode}報價缺失 ${c.base}/USDT | 即時價 API 失敗，不用舊價當進場價，暫停產生進場指令\n`; continue; }
      let entry=liveP, sl=entry*0.97, tp1=entry*1.08, tp2=entry*1.16;
      let devAB_pre = a.confirmClose>0 ? (entry-a.confirmClose)/a.confirmClose*100 : 999;
      if(Math.abs(devAB_pre)>1){ msg+=`⚪${mode}訊號已偏離 ${c.base}/USDT | 確認收盤 ${fmt(a.confirmClose)} | 即時 ${fmt(entry)} | 偏離 ${devAB_pre.toFixed(2)}% | 不追價，等待下一次訊號\n`; continue; }
      foundEntry=true;
      let flow = flowAll;
      let isSmall = c.vol24h<1000000;
      let pTxt = posTxt(isSmall); // V11.30: 真實倉位不用，只顯示比例
      let flowTxt = flowTxtAll;
      let score = 70 + (flow.oiAvailable && flow.oiUp ? 10 : 0) + (flow.takerSource==="近1小時" && flow.buyDom ? 10 : 0) + (a.volDry ? 5 : 0);
      if(isSecondWave) score+=5;
      let devAB = devAB_pre; let devTxtAB = `確認收盤 ${fmt(a.confirmClose)} | 即時 ${fmt(entry)} | 偏離 ${devAB>=0?'+':''}${devAB.toFixed(2)}%`; let rangeTxt = a.range3 < 15 ? "3天高度壓縮" : "3天區間收斂"; let volTxtAB = a.volDry ? "量縮到乾" : (a.volExpand ? ((a.range3<15 && a.priceHeld) ? "壓縮區放量承接" : (a.priceHeld ? "放量但區間未壓縮" : "放量但未確認承接")) : "量未縮乾"); /* V11.30: 只改顯示 */ let explainTxt = isSecondWave ? `漲幅榜二波 + ${rangeTxt}(${a.range3.toFixed(1)}%) + ${volTxtAB} + 15m連2根突破 + 量增1.5x` : (isVolExpandAccum ? `放量承接 + ${rangeTxt}(${a.range3.toFixed(1)}%) + 近3天均量>=前4天*1.2 + 放量期間價格守住 + 15m連2根突破 + 量增1.5x + OI明顯增加 + 主動買盤佔優` : `${rangeTxt}(${a.range3.toFixed(1)}%) + 量縮到乾 + 15m連2根突破 + 量增1.5x`); // V11.30 FIX: B 不要求 range<15 / volDry，解釋改動態，不硬寫量縮到乾，門�
      msg+=`🟢${mode} ${c.base}/USDT | 分數${score} | 入 ${fmt(entry)} | 損 ${fmt(sl)} | 盈 ${fmt(tp1)} / ${fmt(tp2)} | 倉位 ${pTxt} | ${devTxtAB}\n   解釋: ${explainTxt} + 4h距離${a.distToEMA.toFixed(2)}% | ${flowTxt} | 合約 ${c.change24h.toFixed(2)}% | ${spotTxt}\n`;
    } else if(a.isDist){
      // V11.30 FIX 1: C1/C2 另外統計，C3 的 foundEntry 也移到報價+偏離通過後
      // V11.12 FIX 1: C3 獨立，0~8% 乖離也要進分類，不漏掉；C2 只認真正 15m 資料
      let isC3 = a.breakDown && a.volSurge && a.distToEMA>=C3_EMA_BELOW_MIN && (a.distToEMA>=8 || a.distToEMA<=C3_EMA_BELOW || a.distFail); // V11.30: 負乖離加下限 -8%，低於 -8% 代表已經跌太遠，不追空，降級 C1/C2；-1% 門檻不動
      let isC2 = !isC3 && flowAll.takerAvailable && flowAll.takerSource==="近1小時" && flowAll.oiAvailable && flowAll.takerRatio<-5 && !flowAll.oiUp && (a.distToEMA>=8 || a.distFail || a.breakDown); // V11.12: C2 要求 takerSource 必須是近1小時，aggTrades 備援 (最近100筆) 不能觸發 C2；!oiUp = OI 沒有明顯增加，不是 OI 沒增加
      let lvl = isC3 ? 'C3結構破壞-空方訊號' : (isC2 ? 'C2賣壓確認-多單先跑' : 'C1異常待確認-警戒不追'); // V11.30: C3 強度要看 OI/Taker/資金費率，HYPE 型 (負乖離+強賣壓) 與 IOTX 型 (正乖離過大+弱賣壓+資金費率極端) 不是同一強度，不直接等同
      if(lvl.startsWith('C1')){
        foundWarn=true;
        msg+=`🟡${lvl} ${c.base}/USDT | 警戒，不開空，不算倉位 | 4h乖離${a.distToEMA.toFixed(2)}% | 高位放量不漲=${a.distToHigh>-1&&a.distToHigh<2&&a.volSurge} | ${flowTxtAll} | 合約 ${c.change24h.toFixed(2)}% | ${spotTxt}\n`;
      } else if(lvl.startsWith('C2')){
        foundWarn=true;
        msg+=`🟠${lvl} ${c.base}/USDT | 多單先跑，不開空 | 4h乖離${a.distToEMA.toFixed(2)}% | ${flowTxtAll} | OI未明顯增加(>2%才算) | 合約 ${c.change24h.toFixed(2)}% | ${spotTxt}\n`; // V11.12 FIX: 不再直接 takerRatio.toFixed，缺失時會閃退，統一用 flowTxtAll
      } else {
        let liveP3 = await getLivePrice(c.binSym);
        if(liveP3==null){ msg+=`⚪C3報價缺失 ${c.base}/USDT | 即時價 API 失敗，不用舊價當進場價，暫停產生進場指令\n`; continue; }
        let entry=liveP3, sl=entry*1.03, tp1=entry*0.92, tp2=entry*0.84;
        let devC3_pre = a.confirmClose>0 ? (entry-a.confirmClose)/a.confirmClose*100 : 999;
        if(Math.abs(devC3_pre)>1){ msg+=`⚪C3訊號已偏離 ${c.base}/USDT | 確認收盤 ${fmt(a.confirmClose)} | 即時 ${fmt(entry)} | 偏離 ${devC3_pre.toFixed(2)}% | 不追價，等待下一次訊號\n`; continue; }
        foundEntry=true;
        let pTxt2 = posTxt(c.vol24h<1000000); // V11.12: C3 小幣也要 0.10x，不是全部 0.33x
        let devC3 = devC3_pre; msg+=`🔴${lvl} ${c.base}/USDT | 入 ${fmt(entry)} | 損 ${fmt(sl)} | 盈 ${fmt(tp1)} / ${fmt(tp2)} | 倉位 ${pTxt2} | 確認收盤 ${fmt(a.confirmClose)} | 即時 ${fmt(entry)} | 偏離 ${devC3>=0?'+':''}${devC3.toFixed(2)}%\n   解釋: ${lvl} (訊號≠直接追空，需等確認) | 4h乖離${a.distToEMA.toFixed(2)}% | 跌破=${a.breakDown} | ${flowTxtAll} | 合約 ${c.change24h.toFixed(2)}% | ${spotTxt}\n`;
      }
    } else {
      let status = a.range3<15 ? `壓縮中 ${a.range3.toFixed(1)}% (等突破)` : `還在震盪 ${a.range3.toFixed(1)}% (沒壓縮)`;
      let volTxt = a.volDry ? `量縮到乾 ✅` : (a.volExpand ? ((a.range3<15 && a.priceHeld) ? `壓縮區放量承接 (等突破+OI/買盤)` : (a.priceHeld ? `放量但區間未壓縮` : `放量但未確認承接`)) : `量還沒縮`); // V11.30: EDEN 305% 沒壓縮就不再顯示橫盤放量承接，只改顯示，不改進場條件
      msg+=`⚪${c.base}/USDT | ${status} | ${volTxt} | 4h距離${a.distToEMA.toFixed(2)}% | 合約 ${c.change24h.toFixed(2)}% | ${spotTxt} | ${flowTxtAll}\n`;
    }
  }
  if(analyzedCount===0){ msg+=`⚠️本輪無有效分析資料，掃描結果無法判斷，不可當成沒有訊號\n`; } else { msg+=`本輪有效分析 ${analyzedCount}/${cands.length} 個幣，資料缺失 ${missingCount} 個。\n`; if(!foundEntry){ msg+=`未觸發有效進場訊號，繼續等待，不提前埋伏\n`; } } // V11.30 FIX: 有進場也要顯示分析/缺失數，不因 foundEntry=true 就隱藏
  // V11.30: 不追蹤任何持倉


  // V11.30 GitHub 版: 手動測試用，不寫檔案，不追加 V10
  saveResult(msg);
  return;
}
main().catch(e=>{ const errMsg=`⚠️ V11.30 GitHub 版程式執行錯誤
${String(e)}`; try{ saveResult(errMsg); }catch(e2){ console.log(errMsg); } });