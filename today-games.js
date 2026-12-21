/* RJ2KLTCH verified schedule override for Sunday, Dec 20, 2026.
   Schedule times are Eastern. This file only replaces the games lists; player/stat data is untouched. */
(function(){
  const DAY="2026-12-20";
  const NBA = [
    ["WAS","BKN","3:00 PM"],["HOU","TOR","3:30 PM"],["PHX","MEM","4:00 PM"],
    ["UTA","CLE","6:00 PM"],["SAC","MIA","6:00 PM"],["OKC","ATL","7:00 PM"],
    ["SAS","NOP","7:00 PM"],["DET","BOS","8:00 PM"],["GSW","MIL","8:00 PM"],
    ["IND","LAC","10:00 PM"]
  ];
  const NHL = [
    ["OTT","CHI","8:00 AM"],["PHI","BOS","1:00 PM"],["TBL","DET","5:00 PM"],
    ["DAL","WPG","5:00 PM"],["LAK","BUF","6:00 PM"],["NSH","NJD","7:00 PM"],
    ["NYR","NYI","7:00 PM"],["ANA","EDM","7:00 PM"],["SEA","COL","8:00 PM"]
  ];
  const NFL = [
    ["ATL","WAS","13:00"],["BAL","PIT","13:00"],["CIN","CAR","13:00"],
    ["CLE","NYG","13:00"],["IND","TEN","13:00"],["JAX","HOU","13:00"],
    ["MIA","GB","13:00"],["NO","TB","13:00"],["NYJ","ARI","16:05"],
    ["DAL","LA","16:25"],["DEN","LV","16:25"],["DET","MIN","20:20"]
  ];
  // Only use this hand-checked list on its own day (Eastern). On any other day the
  // site keeps the schedule from the daily data refresh.
  const TODAY=new Intl.DateTimeFormat("en-CA",{timeZone:"America/New_York"}).format(new Date());
  if(TODAY!==DAY) return;
  if(window.NBAD) window.NBAD.games=NBA.map(([away,home,tip])=>({away,home,tip,day:DAY}));
  if(window.NHLH&&window.NHLH.HD) {
    window.NHLH.HD.day=DAY;
    window.NHLH.HD.games=NHL.map(([away,home,time])=>({away,home,time,day:DAY}));
  }
  if(window.NFLH&&window.NFLH.ND) {
    window.NFLH.ND.games=NFL.map(([away,home,time])=>({away,home,time,day:DAY}));
  }
})();