/* Global namespace, configuration and icon set. */
window.ATK=window.ATK||{pages:{}};
ATK.root=document.body.dataset.root||'';
ATK.C={
 PAGES:[['overview','Overview','grid'],['live-map','Live GIS Map','map'],['air-quality','Air Quality','wind'],['sensors','Monitoring Stations','cpu'],['alerts','Alerts and Notifications','bell'],['reports','Reports and Analytics','chart'],['community','Community Reports','users'],['settings','Settings','gear']],
 MAP_CENTER:[-0.4833,37.1269],MAP_ZOOM:14,
 RANGES:{'24 hours':24,'7 days':168,'30 days':720},
 CATEGORIES:['Visible smoke','Dust pollution','Unusual odour','Industrial emissions concern','Other environmental observation'],
 REF:'WHO global air quality guidelines 2021, interim target 4, 24-hour mean (PM2.5 37.5, PM10 75 ug/m3). Guidance only, not a Kenyan regulatory limit. Applied here to individual demonstration readings as a screening level.',
 DEFAULTS:{theme:'light',units:'metric',pm25:37.5,pm10:75,notify:true,showPreview:true,showActivity:true,apiBase:'',layers:{sensors:true,industrial:true,settlement:true,school:true,health:true,road:true,hotspot:true,reports:true}},
 LAYER_NAMES:{sensors:'Sensor stations',industrial:'Industrial facilities',settlement:'Residential settlements',school:'Schools',health:'Health facilities',road:'Roads',hotspot:'Potential hotspots (illustrative)',reports:'Community reports (unverified)'},
 ICONS:{grid:'<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
 map:'<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',wind:'<path d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h7"/>',
 cpu:'<rect x="5" y="5" width="14" height="14" rx="2"/><path d="M9 9h6v6H9zM9 1v4M15 1v4M9 19v4M15 19v4M1 9h4M1 15h4M19 9h4M19 15h4"/>',bell:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21h4"/>',
 chart:'<path d="M3 3v18h18M7 15l4-4 3 3 5-6"/>',users:'<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0M16 5a3 3 0 0 1 0 6M21 20a6 6 0 0 0-4-5.6"/>',
 gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/>',moon:'<path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z"/>',
 menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',search:'<circle cx="11" cy="11" r="7"/><path d="m21 21-4-4"/>'}
};
