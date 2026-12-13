// ============================================================
// sprites.js - 全部飞船用代码绘制（Canvas 路径 + 渐变），
// 预渲染到离屏画布，不再使用任何 PNG 图片资源。
// 每艘船按原图的外形与配色复刻：
//   玩家银蓝战斗机 / 无人机金色蜂形 / 拦截机深蓝重甲 /
//   精英品红蝶形 / 指挥官紫色蝶形 / Boss 红翼双头恶魔
// ============================================================

// 把一艘船画到离屏画布上，scale 倍超采样保证放大时清晰
function makeSprite(w, h, scale, drawFn) {
    const c = document.createElement('canvas');
    c.width = w * scale;
    c.height = h * scale;
    const g = c.getContext('2d');
    g.scale(scale, scale);
    drawFn(g, w, h);
    return c;
}

// 左右镜像绘制：fn 只画右半边，自动补左半边
function mirrored(g, cx, fn) {
    fn();
    g.save();
    g.translate(2 * cx, 0);
    g.scale(-1, 1);
    fn();
    g.restore();
}

function path(g, pts, fill, stroke, lineWidth) {
    g.beginPath();
    pts.forEach((p, i) => {
        if (p.length === 2) {
            if (i === 0) g.moveTo(p[0], p[1]); else g.lineTo(p[0], p[1]);
        } else if (p.length === 4) {
            g.quadraticCurveTo(p[0], p[1], p[2], p[3]);
        } else if (p.length === 6) {
            g.bezierCurveTo(p[0], p[1], p[2], p[3], p[4], p[5]);
        }
    });
    g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lineWidth || 1.2; g.stroke(); }
}

function grad(g, x0, y0, x1, y1, stops) {
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(s => gr.addColorStop(s[0], s[1]));
    return gr;
}

function glow(g, x, y, r, inner, outer) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, inner);
    gr.addColorStop(1, outer || 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
}

function ellipse(g, x, y, rx, ry, fill, stroke) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1.2; g.stroke(); }
}

function line(g, pts, stroke, lineWidth) {
    g.strokeStyle = stroke;
    g.lineWidth = lineWidth || 1.2;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    pts.forEach((p, i) => {
        if (p.length === 2) {
            if (i === 0) g.moveTo(p[0], p[1]); else g.lineTo(p[0], p[1]);
        } else if (p.length === 4) {
            g.quadraticCurveTo(p[0], p[1], p[2], p[3]);
        }
    });
    g.stroke();
}

// ------------------------------------------------------------
// 玩家：银蓝战斗机（机头向上，宽三角翼）
// ------------------------------------------------------------
function drawPlayerShip(g) {
    const cx = 50;
    mirrored(g, cx, () => {
        // 主翼：宽大三角翼，翼尖垂到下部
        path(g, [[53, 32], [97, 70], [97, 84], [88, 82], [59, 76], [54, 56]],
            grad(g, 53, 32, 97, 84, [[0, '#d9eaf6'], [0.5, '#93b4cf'], [1, '#4e6f8f']]),
            '#2c465e', 1.6);
        // 翼面内层暗面
        path(g, [[58, 48], [88, 74], [86, 79], [60, 68]],
            grad(g, 58, 48, 88, 79, [[0, 'rgba(70,105,140,0.55)'], [1, 'rgba(40,70,100,0.75)']]));
        // 前缘青光
        line(g, [[55, 36], [94, 71]], 'rgba(120,225,255,0.9)', 2);
        // 翼面面板线
        line(g, [[62, 52], [84, 74]], 'rgba(44,70,94,0.55)', 1);
        line(g, [[66, 44], [90, 68]], 'rgba(44,70,94,0.4)', 1);
        // 翼尖吊舱
        ellipse(g, 95, 77, 3.4, 7,
            grad(g, 92, 70, 98, 84, [[0, '#eef7fd'], [1, '#5d82a5']]), '#2c465e');
        // 垂尾
        path(g, [[59, 64], [67, 48], [70, 72], [61, 78]],
            grad(g, 59, 48, 70, 78, [[0, '#e2eff9'], [1, '#6d90b2']]), '#2c465e', 1.3);
        // 鸭翼（前部小翼）
        path(g, [[55, 30], [74, 42], [72, 48], [56, 42]],
            grad(g, 55, 30, 74, 48, [[0, '#eef7fd'], [1, '#7ea4c2']]), '#2c465e', 1.2);
        line(g, [[57, 33], [72, 43]], 'rgba(120,225,255,0.9)', 1.6);
        // 翼尖航行灯
        glow(g, 96, 72, 6, 'rgba(140,240,255,0.95)', 'rgba(0,160,255,0)');
        ellipse(g, 96, 72, 1.9, 1.9, '#ffffff');
        // 翼面红色点缀条
        line(g, [[64, 60], [86, 80]], 'rgba(216,58,42,0.85)', 2.2);
    });
    // 机身（宽短，机头尖）
    path(g, [[50, 2], [55, 15, 59, 32, 60, 52], [58, 87], [42, 87], [40, 52], [41, 32, 45, 15, 50, 2]],
        grad(g, 40, 0, 60, 0, [[0, '#6d90b2'], [0.5, '#f6fbfe'], [1, '#6d90b2']]),
        '#2c465e', 1.6);
    // 机头青色脊线与侧线
    path(g, [[50, 5], [52.5, 27], [47.5, 27]], 'rgba(0,175,230,0.75)');
    mirrored(g, cx, () => line(g, [[56, 34], [57, 62]], 'rgba(44,70,94,0.5)', 1.1));
    // 座舱盖
    path(g, [[50, 25], [55.5, 33, 56.5, 45, 53.5, 54], [51.5, 58, 48.5, 58, 46.5, 54],
             [43.5, 45, 44.5, 33, 50, 25]],
        grad(g, 44, 25, 56, 58, [[0, '#8fe2ff'], [0.35, '#14608f'], [1, '#061f38']]),
        '#0b3a5c', 1.3);
    ellipse(g, 47.8, 35, 1.8, 5, 'rgba(255,255,255,0.8)');
    // 机身红蓝条纹
    mirrored(g, cx, () => line(g, [[55, 56], [56, 84]], 'rgba(216,58,42,0.8)', 1.8));
    // 机身面板线
    line(g, [[43, 67], [57, 67]], 'rgba(44,70,94,0.55)', 1);
    line(g, [[43, 77], [57, 77]], 'rgba(44,70,94,0.55)', 1);
    // 尾部四处青色光焰（原图翼根与机身下都有）
    [33, 44, 56, 67].forEach(x => {
        glow(g, x, 91, 8.5, 'rgba(160,240,255,0.95)', 'rgba(0,160,255,0)');
        ellipse(g, x, 90, 2.4, 5, '#d9f8ff');
    });
}

// ------------------------------------------------------------
// 无人机：金色蜂形（尖翼，机头向上，游戏里旋转朝下）
// ------------------------------------------------------------
function drawDrone(g) {
    const cx = 50;
    mirrored(g, cx, () => {
        // 尖翼：上缘斜出，翼尖在中部，下缘双尖
        path(g, [[54, 32], [80, 42], [97, 52], [90, 62], [94, 88], [80, 76], [72, 86],
                 [64, 70], [56, 56]],
            grad(g, 54, 32, 97, 88, [[0, '#ffbe2e'], [0.5, '#e88f00'], [1, '#8f5200']]),
            '#6e3f00', 1.6);
        // 翼内暗面
        path(g, [[58, 44], [82, 54], [88, 78], [72, 70], [60, 58]],
            'rgba(140,80,0,0.45)');
        // 翼脉
        line(g, [[57, 42], [84, 54, 93, 58]], 'rgba(110,63,0,0.6)', 1.2);
        line(g, [[57, 52], [76, 64, 88, 82]], 'rgba(110,63,0,0.5)', 1.1);
        // 发光能量脉络 + 翼尖光点
        line(g, [[56, 38], [78, 46, 94, 54]], 'rgba(255,220,110,0.9)', 1.7);
        glow(g, 94, 54, 5, 'rgba(255,220,110,0.9)', 'rgba(255,160,0,0)');
        ellipse(g, 94, 54, 1.6, 1.6, '#fff6c0');
        // 头顶双炮
        line(g, [[57, 22], [59, 12, 58, 4]], '#7a4a00', 3);
        ellipse(g, 58, 4, 2.4, 2.4, '#ffd34d', '#6e3f00');
    });
    // 腹部
    path(g, [[50, 97], [59, 84, 61, 68, 57, 52], [43, 52], [39, 68, 41, 84, 50, 97]],
        grad(g, 39, 52, 61, 97, [[0, '#f5a623'], [1, '#9c5c00']]), '#6e3f00', 1.6);
    [63, 73, 82].forEach(y => {
        line(g, [[50 - (97 - y) * 0.34, y], [50, y + 3.5, 50 + (97 - y) * 0.34, y]],
            'rgba(110,63,0,0.7)', 2.2);
    });
    // 胸部圆体
    ellipse(g, 50, 40, 18.5, 21,
        grad(g, 32, 19, 68, 61, [[0, '#ffe98a'], [0.5, '#f5a623'], [1, '#b96a00']]),
        '#6e3f00');
    // 胸甲弧线
    line(g, [[36, 34], [50, 42, 64, 34]], 'rgba(110,63,0,0.5)', 1.3);
    glow(g, 50, 42, 15, 'rgba(255,246,190,0.95)', 'rgba(255,170,0,0)');
    ellipse(g, 50, 42, 6.5, 8.5, '#fff6c0');
    // 头（与胸部融合，暗眼发光）
    ellipse(g, 50, 19, 10.5, 9.5,
        grad(g, 40, 10, 60, 28, [[0, '#ffcf4d'], [1, '#c47400']]), '#6e3f00');
    // 大复眼：橙红虹膜 + 竖瞳 + 高光
    mirrored(g, cx, () => {
        glow(g, 55, 19, 7, 'rgba(255,120,40,0.85)', 'rgba(255,80,0,0)');
        ellipse(g, 55, 19, 3.6, 4.6,
            grad(g, 51, 14, 59, 24, [[0, '#ffe2b8'], [0.4, '#ff7a1a'], [1, '#8a2c00']]), '#4a2a00');
        ellipse(g, 55, 19, 1.1, 3.2, '#1a0c00');
        ellipse(g, 53.8, 16.5, 1, 1.5, 'rgba(255,255,255,0.95)');
    });
    // 尾部毒刺
    path(g, [[46, 92], [50, 100], [54, 92]], '#5e3400', '#3d2200', 1);
}

// ------------------------------------------------------------
// 拦截机：深蓝重甲（双侧吊舱 + 青色核心，层叠装甲）
// ------------------------------------------------------------
function drawInterceptor(g) {
    const cx = 50;
    mirrored(g, cx, () => {
        // 侧翼
        path(g, [[56, 40], [82, 48], [84, 68], [56, 66]],
            grad(g, 56, 40, 84, 68, [[0, '#1d3a5f'], [1, '#081426']]), '#1f5a86', 1.4);
        line(g, [[60, 52], [82, 56]], 'rgba(53,213,255,0.5)', 1.2);
        // 侧吊舱（粗壮竖舱，顶部炮管）
        path(g, [[70, 14], [90, 14], [93, 26, 93, 54, 89, 70], [71, 70], [67, 54, 67, 26, 70, 14]],
            grad(g, 67, 14, 93, 70, [[0, '#2f5684'], [0.45, '#12293f'], [1, '#040b16']]),
            '#1f5a86', 1.6);
        path(g, [[76, 14], [76, 4], [82, 4], [82, 14]], '#1d3a5f', '#1f5a86', 1.2);
        // 吊舱装甲分段 + 青光缝
        line(g, [[69, 34], [91, 34]], 'rgba(53,213,255,0.35)', 1.1);
        line(g, [[69, 52], [91, 52]], 'rgba(53,213,255,0.35)', 1.1);
        line(g, [[80, 24], [80, 60]], '#35d5ff', 2.4);
        ellipse(g, 80, 19, 3, 3, '#c9f6ff');
        glow(g, 80, 74, 9, 'rgba(120,230,255,0.9)', 'rgba(0,140,255,0)');
        ellipse(g, 80, 72, 3.2, 5, '#d9fbff');
    });
    // 中央机身
    path(g, [[50, 6], [65, 22], [68, 56], [59, 84], [50, 93], [41, 84], [32, 56], [35, 22]],
        grad(g, 32, 6, 68, 93, [[0, '#2f5684'], [0.45, '#12293f'], [1, '#040b16']]),
        '#1f5a86', 1.6);
    // 装甲板
    path(g, [[50, 14], [60, 26], [58, 40], [42, 40], [40, 26]],
        grad(g, 40, 14, 60, 40, [[0, 'rgba(90,150,200,0.5)'], [1, 'rgba(20,50,85,0.5)']]));
    path(g, [[40, 62], [60, 62], [56, 80], [50, 86], [44, 80]],
        'rgba(20,50,85,0.55)');
    line(g, [[38, 32], [62, 32]], 'rgba(53,213,255,0.45)', 1.1);
    line(g, [[50, 10], [50, 24]], 'rgba(53,213,255,0.6)', 1.4);
    // 青色核心眼：虹膜 + 竖瞳
    glow(g, 50, 47, 18, 'rgba(140,240,255,0.95)', 'rgba(0,160,255,0)');
    ellipse(g, 50, 47, 9, 10.5,
        grad(g, 41, 37, 59, 58, [[0, '#ffffff'], [0.4, '#35d5ff'], [1, '#0a4a70']]), '#35d5ff');
    ellipse(g, 50, 47, 2.4, 7, '#04121e');
    ellipse(g, 46.8, 41.5, 1.8, 2.6, 'rgba(255,255,255,0.95)');
    // 能量脉络：核心连到两侧吊舱
    line(g, [[42, 44], [34, 40, 26, 42]], 'rgba(53,213,255,0.8)', 1.6);
    line(g, [[58, 44], [66, 40, 74, 42]], 'rgba(53,213,255,0.8)', 1.6);
    line(g, [[50, 58], [50, 82]], 'rgba(53,213,255,0.7)', 1.6);
    // 小灯列
    [42, 58].forEach(x => {
        ellipse(g, x, 70, 1.8, 1.8, '#35d5ff');
        ellipse(g, x, 77, 1.4, 1.4, '#35d5ff');
    });
    glow(g, 50, 95, 7, 'rgba(120,230,255,0.85)', 'rgba(0,140,255,0)');
}

// ------------------------------------------------------------
// 精英 / 指挥官：蝶形虫体（锯齿翼缘，同外形不同配色）
// ------------------------------------------------------------
function drawInsect(g, pal) {
    const cx = 50;
    mirrored(g, cx, () => {
        // 上翅：外缘锯齿（羽状尖）
        path(g, [[54, 46], [62, 26, 78, 12, 97, 5], [90, 20], [95, 26], [86, 34],
                 [91, 42], [80, 48], [82, 56], [68, 60], [57, 56]],
            grad(g, 54, 46, 97, 5, [[0, pal.wingDeep], [0.5, pal.wing], [1, pal.wingLight]]),
            pal.dark, 1.5);
        // 上翅内层暗膜
        path(g, [[57, 46], [68, 30, 80, 20, 90, 14], [82, 34, 72, 46, 62, 52]],
            pal.membrane);
        // 下翅（锯齿）
        path(g, [[55, 58], [74, 54, 90, 58, 97, 66], [86, 70], [90, 76], [74, 78], [58, 71]],
            grad(g, 55, 58, 97, 66, [[0, pal.wingDeep], [1, pal.wing]]),
            pal.dark, 1.4);
        // 翼脉（分支）
        line(g, [[57, 46], [76, 30, 93, 10]], pal.vein, 1.2);
        line(g, [[57, 49], [74, 42, 87, 34]], pal.vein, 1.1);
        line(g, [[58, 52], [70, 52, 80, 55]], pal.vein, 1);
        line(g, [[58, 63], [78, 62, 92, 66]], pal.vein, 1.1);
        // 翼面眼斑：同心圆，像盯着玩家的眼睛
        ellipse(g, 80, 27, 7, 5.4, pal.spot);
        ellipse(g, 80, 27, 4.4, 3.4, pal.dark);
        glow(g, 80, 27, 6, pal.coreGlow, 'rgba(0,0,0,0)');
        ellipse(g, 80, 27, 2.2, 2.6, pal.core);
        ellipse(g, 70, 63, 4.2, 2.4, pal.spot);
        // 发光脉络沿上翅前缘
        line(g, [[56, 44], [72, 26, 94, 8]], pal.accent, 1.5);
        // 腿（两节，带爪尖）
        g.strokeStyle = pal.dark;
        g.lineWidth = 2.6;
        g.lineCap = 'round';
        [[[60, 66], [76, 78], [72, 95]], [[57, 72], [67, 86], [59, 98]]].forEach(l => {
            g.beginPath();
            g.moveTo(l[0][0], l[0][1]);
            g.lineTo(l[1][0], l[1][1]);
            g.lineTo(l[2][0], l[2][1]);
            g.stroke();
        });
        // 羽状触角
        line(g, [[55, 27], [63, 15, 72, 10]], pal.dark, 2);
        line(g, [[60, 19], [66, 12]], pal.dark, 1.2);
        line(g, [[64, 15], [70, 9]], pal.dark, 1.2);
        glow(g, 72, 10, 5, pal.coreGlow, 'rgba(0,0,0,0)');
        ellipse(g, 72, 10, 2.4, 2.4, pal.accent);
    });
    // 腹部
    path(g, [[50, 95], [59, 81, 60, 62, 55, 47], [45, 47], [40, 62, 41, 81, 50, 95]],
        grad(g, 40, 47, 60, 95, [[0, pal.body], [1, pal.wingDeep]]), pal.dark, 1.5);
    [58, 70, 81].forEach(y => {
        line(g, [[50 - (95 - y) * 0.3, y], [50, y + 3, 50 + (95 - y) * 0.3, y]],
            pal.vein, 1.6);
    });
    glow(g, 50, 66, 14, pal.coreGlow, 'rgba(0,0,0,0)');
    ellipse(g, 50, 64, 5.5, 10.5, pal.core);
    // 胸部与头
    ellipse(g, 50, 43, 10.5, 11.5,
        grad(g, 40, 32, 60, 55, [[0, pal.wingLight], [1, pal.wingDeep]]), pal.dark);
    path(g, [[50, 22], [57, 26, 58, 34, 54, 39], [46, 39], [42, 34, 43, 26, 50, 22]],
        grad(g, 42, 22, 58, 39, [[0, pal.body], [1, pal.wingDeep]]), pal.dark, 1.3);
    glow(g, 46.5, 31, 4.5, pal.coreGlow, 'rgba(0,0,0,0)');
    glow(g, 53.5, 31, 4.5, pal.coreGlow, 'rgba(0,0,0,0)');
    ellipse(g, 46.5, 31, 2, 2.6, pal.accent);
    ellipse(g, 53.5, 31, 2, 2.6, pal.accent);
    glow(g, 50, 94, 6, pal.coreGlow, 'rgba(0,0,0,0)');
}

const ELITE_PALETTE = {
    wing: '#e8129b', wingLight: '#ff6ad5', wingDeep: '#6e0047',
    body: '#b8006e', core: '#ffd0f0', coreGlow: 'rgba(255,80,200,0.9)',
    accent: '#ff8c1a', dark: '#42002a', vein: 'rgba(66,0,42,0.6)',
    spot: 'rgba(255,190,240,0.45)', membrane: 'rgba(110,0,71,0.45)'
};
const COMMANDER_PALETTE = {
    wing: '#8b3fe0', wingLight: '#bd85ff', wingDeep: '#2e0d5e',
    body: '#5c1fa8', core: '#ecd6ff', coreGlow: 'rgba(190,110,255,0.9)',
    accent: '#ff3b30', dark: '#1a0538', vein: 'rgba(26,5,56,0.6)',
    spot: 'rgba(220,190,255,0.45)', membrane: 'rgba(46,13,94,0.45)'
};

// ------------------------------------------------------------
// Boss：红翼双头恶魔（180x80，蝠翼膜 + 分指翼脉）
// ------------------------------------------------------------
function drawBoss(g, pal) {
    const cx = 90;
    mirrored(g, cx, () => {
        // 蝠翼膜：上缘长尖，下缘波浪扇贝
        path(g, [[102, 28], [140, 8, 166, 3, 180, 8], [168, 22], [177, 30], [160, 37],
                 [169, 48], [150, 53], [153, 64], [128, 59], [106, 50]],
            grad(g, 102, 28, 179, 30, [[0, pal.wing[0]], [0.55, pal.wing[1]], [1, pal.wing[2]]]),
            pal.wingEdge, 1.5);
        // 分指翼脉（从肩部放射）
        line(g, [[105, 32], [144, 15, 177, 9]], pal.vein, 1.4);
        line(g, [[105, 38], [142, 33, 173, 32]], pal.vein, 1.3);
        line(g, [[105, 44], [136, 48, 164, 51]], pal.vein, 1.2);
        line(g, [[106, 48], [128, 55, 149, 61]], pal.vein, 1.1);
        // 发光能量脉络沿翼前缘到翼尖
        line(g, [[104, 30], [140, 12, 176, 8]], pal.eyeCore, 1.6);
        glow(g, 177, 8, 6, pal.eyeGlow, pal.eyeFade);
        ellipse(g, 177, 8, 2, 2, '#ffffff');
        // 爪腿（粗壮弯曲，尖端向下）
        [[[104, 48], [124, 62], [118, 77]], [[98, 52], [110, 66], [102, 79]],
         [[112, 44], [136, 56], [134, 72]]].forEach(l => {
            path(g, [l[0], [l[1][0], l[1][1], l[2][0], l[2][1]],
                     [l[2][0] - 4, l[2][1] - 2], [l[1][0] - 6, l[1][1] - 4, l[0][0] - 3, l[0][1] + 2]],
                grad(g, l[0][0], l[0][1], l[2][0], l[2][1], [[0, pal.leg[0]], [1, pal.leg[1]]]),
                '#12090b', 1.2);
        });
        // 头：弯角 + 眉脊 + 绿眼 + 红口獠牙
        line(g, [[115, 20], [106, 8, 114, 2]], pal.horn, 4);
        line(g, [[132, 20], [141, 8, 133, 2]], pal.horn, 4);
        path(g, [[123, 13], [134, 17, 137, 27, 133, 36], [128, 41, 118, 41, 113, 36],
                 [109, 27, 112, 17, 123, 13]],
            grad(g, 109, 13, 137, 41, [[0, pal.head[0]], [0.55, pal.head[1]], [1, pal.head[2]]]),
            '#12090b', 1.4);
        // 眉脊
        line(g, [[113, 23], [120, 21]], '#2a1a1c', 2.6);
        line(g, [[126, 21], [133, 23]], '#2a1a1c', 2.6);
        glow(g, 117.5, 27, 7, pal.eyeGlow, pal.eyeFade);
        glow(g, 128.5, 27, 7, pal.eyeGlow, pal.eyeFade);
        ellipse(g, 117.5, 27, 2.8, 3.4, pal.eyeCore);
        ellipse(g, 128.5, 27, 2.8, 3.4, pal.eyeCore);
        ellipse(g, 117.5, 27, 1, 2.4, '#0a0a0a');
        ellipse(g, 128.5, 27, 1, 2.4, '#0a0a0a');
        // 红口与獠牙
        path(g, [[114, 34], [123, 38, 132, 34, 132, 34], [123, 40, 114, 34, 114, 34]], pal.mouth);
        glow(g, 123, 36, 7.5, pal.mouthGlow, pal.eyeFade);
        path(g, [[116.5, 35.5], [119.5, 35.5], [118, 40]], '#f2e8d8');
        path(g, [[126.5, 35.5], [129.5, 35.5], [128, 40]], '#f2e8d8');
        path(g, [[121, 38.5], [122.6, 38.5], [121.8, 35.8]], '#f2e8d8');
        path(g, [[124, 38.5], [125.6, 38.5], [124.8, 35.8]], '#f2e8d8');
    });
    // 中央躯干
    path(g, [[90, 4], [99, 17, 105, 32, 104, 48], [101, 63, 96, 71, 90, 75],
             [84, 71, 79, 63, 76, 48], [75, 32, 81, 17, 90, 4]],
        grad(g, 75, 4, 105, 75, [[0, pal.body[0]], [0.5, pal.body[1]], [1, pal.body[2]]]),
        '#0f0709', 1.5);
    // 胸甲分节
    [24, 34, 44, 54].forEach(y => {
        line(g, [[90 - (y < 40 ? 12 : 10), y], [90, y + 4.5, 90 + (y < 40 ? 12 : 10), y]],
            pal.seam, 1.3);
    });
    line(g, [[90, 10], [90, 62]], pal.seam, 1.2);
    // 中央核心眼
    glow(g, 90, 40, 16, pal.eyeGlow, pal.eyeFade);
    ellipse(g, 90, 40, 7, 9, grad(g, 83, 31, 97, 49,
        [[0, '#ffffff'], [0.4, pal.gem[1]], [1, pal.gemEdge]]), pal.gemEdge);
    ellipse(g, 90, 40, 2.2, 6, '#0a0a0a');
    ellipse(g, 87.6, 35.5, 1.6, 2.4, 'rgba(255,255,255,0.95)');
    // 脉络从核心连向双头与宝石
    line(g, [[84, 34], [76, 28, 70, 30]], pal.eyeCore, 1.3);
    line(g, [[96, 34], [104, 28, 110, 30]], pal.eyeCore, 1.3);
    line(g, [[90, 50], [90, 62]], pal.eyeCore, 1.3);
    // 肩刺
    mirrored(g, cx, () => {
        path(g, [[100, 20], [114, 11], [105, 29]], pal.head[1], '#0f0709', 1.2);
        path(g, [[102, 35], [116, 30], [105, 44]], pal.head[1], '#0f0709', 1.2);
    });
    // 底部三颗绿宝石
    [[74, 66], [90, 70], [106, 66]].forEach(p => {
        glow(g, p[0], p[1], 9.5, pal.eyeGlow, pal.eyeFade);
        path(g, [[p[0], p[1] - 6.5], [p[0] + 4.2, p[1]], [p[0], p[1] + 7.5], [p[0] - 4.2, p[1]]],
            grad(g, p[0], p[1] - 6, p[0], p[1] + 7, [[0, pal.gem[0]], [1, pal.gem[1]]]),
            pal.gemEdge, 1);
    });

    // 变体专属装饰
    if (pal.feature === 'frost') {
        // 翼尖与头顶的冰晶
        mirrored(g, cx, () => {
            [[170, 14, 16], [150, 8, 12], [123, 6, 11]].forEach(c => {
                path(g, [[c[0] - 4, c[1] + 6], [c[0], c[1] - c[2]], [c[0] + 4, c[1] + 6]],
                    'rgba(170,235,255,0.85)', 'rgba(90,180,230,0.9)', 1);
            });
        });
    } else if (pal.feature === 'toxic') {
        // 背部毒刺 + 爪尖毒液滴
        mirrored(g, cx, () => {
            [[104, 26], [112, 38], [106, 50]].forEach(p => {
                path(g, [[p[0], p[1]], [p[0] + 13, p[1] - 7], [p[0] + 3, p[1] + 6]],
                    '#3d5a16', '#16240a', 1);
            });
            [[118, 79], [102, 81], [134, 74]].forEach(p => {
                glow(g, p[0], p[1], 5, 'rgba(170,255,60,0.8)', 'rgba(120,220,0,0)');
                ellipse(g, p[0], p[1], 1.8, 2.6, '#c6ff5e');
            });
        });
    } else if (pal.feature === 'void') {
        // 双头王冠刺 + 翼面星屑
        mirrored(g, cx, () => {
            [[114, 12], [123, 8], [132, 12]].forEach(p => {
                path(g, [[p[0] - 3.5, p[1] + 4], [p[0], p[1] - 8], [p[0] + 3.5, p[1] + 4]],
                    '#c9a6ff', '#4a2a7a', 1);
            });
            [[140, 24], [158, 36], [130, 44], [166, 20], [146, 52]].forEach(p => {
                ellipse(g, p[0], p[1], 1.5, 1.5, 'rgba(255,220,255,0.95)');
            });
        });
    }
}

// ------------------------------------------------------------
// 预渲染全部飞船（尺寸与原 PNG 一致，超采样保证清晰）
// ------------------------------------------------------------
const playerImg = makeSprite(50, 50, 4, g => { g.scale(0.5, 0.5); drawPlayerShip(g); });
const enemyImg = makeSprite(40, 40, 5, g => { g.scale(0.4, 0.4); drawDrone(g); });
const interceptorImg = makeSprite(40, 40, 5, g => { g.scale(0.4, 0.4); drawInterceptor(g); });
const commanderImg = makeSprite(40, 40, 5, g => { g.scale(0.4, 0.4); drawInsect(g, COMMANDER_PALETTE); });
const eliteImg = makeSprite(40, 40, 5, g => { g.scale(0.4, 0.4); drawInsect(g, ELITE_PALETTE); });
// Boss 四种外观，每次出现轮换（第 5/10/15/20 关依次登场）
const BOSS_VARIANTS = [
    {
        name: '血翼恶魔', feature: 'blood',
        wing: ['#6e121c', '#b3242e', '#d93a32'], wingEdge: '#3d080e', vein: 'rgba(61,8,14,0.65)',
        leg: ['#5a3d3d', '#241619'], horn: '#8a6a4a',
        head: ['#8a6a52', '#4a3436', '#1e1214'], body: ['#6b4a44', '#382628', '#140b0d'],
        seam: 'rgba(215,170,145,0.4)',
        eyeGlow: 'rgba(140,255,90,0.95)', eyeFade: 'rgba(60,220,40,0)', eyeCore: '#e2ffb8',
        mouth: '#c41616', mouthGlow: 'rgba(255,60,40,0.55)',
        gem: ['#eaffc9', '#2fb81a'], gemEdge: '#1d7a0e',
        glowRgb: '255, 0, 0',
        bullet: ['rgba(255,200,160,0.95)', 'rgba(255,60,40,0.8)', 'rgba(255,0,0,0)']
    },
    {
        name: '寒霜巨蛾', feature: 'frost',
        wing: ['#123a5e', '#1f6fa8', '#5ec8e8'], wingEdge: '#0a2438', vein: 'rgba(10,36,56,0.65)',
        leg: ['#3d5a6e', '#16222c'], horn: '#cfe8f2',
        head: ['#b8d4e2', '#4a6a7e', '#1c2c38'], body: ['#5e7e92', '#2c4252', '#101c26'],
        seam: 'rgba(190,230,250,0.45)',
        eyeGlow: 'rgba(120,220,255,0.95)', eyeFade: 'rgba(40,160,255,0)', eyeCore: '#e8fbff',
        mouth: '#1a7ab8', mouthGlow: 'rgba(60,190,255,0.55)',
        gem: ['#eafcff', '#1a9ad8'], gemEdge: '#0e5a80',
        glowRgb: '60, 190, 255',
        bullet: ['rgba(220,250,255,0.95)', 'rgba(70,190,255,0.8)', 'rgba(0,120,255,0)']
    },
    {
        name: '毒焰君主', feature: 'toxic',
        wing: ['#2e4a0e', '#5a8a16', '#a8d81e'], wingEdge: '#1a2c08', vein: 'rgba(26,44,8,0.65)',
        leg: ['#4a5a2e', '#1e2612'], horn: '#d8c86a',
        head: ['#a8b86a', '#4e5e2e', '#222e12'], body: ['#6e7e44', '#38441e', '#161e0a'],
        seam: 'rgba(220,240,160,0.4)',
        eyeGlow: 'rgba(255,230,90,0.95)', eyeFade: 'rgba(240,200,0,0)', eyeCore: '#fff8c9',
        mouth: '#8ab81a', mouthGlow: 'rgba(170,255,60,0.55)',
        gem: ['#f4ffc9', '#7ab81a'], gemEdge: '#4a700e',
        glowRgb: '150, 230, 40',
        bullet: ['rgba(250,255,200,0.95)', 'rgba(170,230,50,0.8)', 'rgba(100,180,0,0)']
    },
    {
        name: '虚空紫皇', feature: 'void',
        wing: ['#34125e', '#6a24a8', '#a83ad9'], wingEdge: '#1e0838', vein: 'rgba(30,8,56,0.65)',
        leg: ['#4a3d5e', '#1e162c'], horn: '#c9a6ff',
        head: ['#9a7ab8', '#4e346e', '#221238'], body: ['#6a4a8a', '#3a2452', '#180e2c'],
        seam: 'rgba(220,190,250,0.42)',
        eyeGlow: 'rgba(255,120,230,0.95)', eyeFade: 'rgba(230,40,200,0)', eyeCore: '#ffe2fa',
        mouth: '#b81a9a', mouthGlow: 'rgba(255,60,220,0.55)',
        gem: ['#ffeaff', '#b81ad8'], gemEdge: '#700e80',
        glowRgb: '200, 60, 255',
        bullet: ['rgba(255,220,250,0.95)', 'rgba(230,80,230,0.8)', 'rgba(160,0,200,0)']
    }
];
const bossImgs = BOSS_VARIANTS.map(pal => makeSprite(180, 80, 3, g => drawBoss(g, pal)));
const enemyBossImg = bossImgs[0];

// 白色剪影（受击闪白用）：把精灵图染成纯白，保留轮廓
function makeSilhouette(sprite) {
    const c = document.createElement('canvas');
    c.width = sprite.width;
    c.height = sprite.height;
    const g = c.getContext('2d');
    g.drawImage(sprite, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
    return c;
}
[playerImg, enemyImg, interceptorImg, commanderImg, eliteImg, ...bossImgs]
    .forEach(s => { s.white = makeSilhouette(s); });
