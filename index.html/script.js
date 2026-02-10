// STATE MANAGEMENT
let state = {
    selected: null,
    category: null,
    compare: [],
    favorites: JSON.parse(localStorage.getItem('ptFavorites') || '[]'),
    theme: localStorage.getItem('ptTheme') || 'dark',
    sound: localStorage.getItem('ptSound') !== 'false',
    quiz: { score: 0, num: 0, level: 'easy', timer: null },
    anim: { speed: 1, paused: false, zoom: 1 },
    scene: null,
    renderer: null,
    animId: null
};

// INITIALIZATION
window.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        document.getElementById('loading').classList.add('hidden');
        init();
    }, 800);
});

function init() {
    applyTheme();
    renderTable();
    renderCategories();
    renderCharts();
    setupEvents();
    toast('Welcome! All 118 Elements Loaded 🎉');
}

// APPLY THEME
function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    const icon = state.theme === 'dark' ? '🌙' : '☀️';
    document.getElementById('themeBtn').textContent = icon + ' Theme';
    document.getElementById('themeBtnMobile').textContent = icon;
}

// RENDER TABLE
function renderTable() {
    const html = ELEMENTS.map(el => `
        <div class="element ${state.category && el.cat !== state.category ? 'dimmed' : ''}"
             style="grid-column:${el.g||'auto'};grid-row:${el.p};border-color:${el.c};color:${el.c}"
             data-element='${JSON.stringify(el)}'>
            <div class="num">${el.num}</div>
            <div class="sym">${el.s}</div>
            <div class="name">${el.n}</div>
            <div class="mass">${el.m}</div>
        </div>
    `).join('');
    document.getElementById('table').innerHTML = html;
    
    // Add click events
    document.querySelectorAll('.element').forEach(elem => {
        elem.addEventListener('click', () => {
            const el = JSON.parse(elem.dataset.element);
            handleElementClick(el);
        });
    });
}

// RENDER CATEGORIES
function renderCategories() {
    const html = Object.entries(CATS).map(([key, cat]) => `
        <button class="cat-btn ${state.category === key ? 'active' : ''}"
                style="border-color:${cat.color};color:${cat.color}"
                data-category="${key}">
            ${cat.name}
        </button>
    `).join('');
    document.getElementById('categories').innerHTML = html;
    
    document.querySelectorAll('.cat-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const cat = btn.dataset.category;
            state.category = state.category === cat ? null : cat;
            renderTable();
            renderCategories();
        });
    });
}

// RENDER CHARTS
function renderCharts() {
    const reactive = [...ELEMENTS].sort((a,b) => b.r - a.r).slice(0,6);
    const heavy = [...ELEMENTS].sort((a,b) => b.m - a.m).slice(0,6);
    const light = [...ELEMENTS].sort((a,b) => a.m - b.m).slice(0,6);
    
    const html = `
        <h2>📊 Element Rankings</h2>
        <div class="chart-grid">
            <div class="chart-card">
                <h3>🔥 Most Reactive</h3>
                ${reactive.map(el => `
                    <div class="chart-item" style="border-left-color:${el.c}" data-element='${JSON.stringify(el)}'>
                        <span style="color:${el.c}">${el.num}. ${el.s} - ${el.n}</span>
                        <span>⚡${el.r}/10</span>
                    </div>
                `).join('')}
            </div>
            <div class="chart-card">
                <h3>⚖️ Heaviest</h3>
                ${heavy.map(el => `
                    <div class="chart-item" style="border-left-color:${el.c}" data-element='${JSON.stringify(el)}'>
                        <span style="color:${el.c}">${el.num}. ${el.s} - ${el.n}</span>
                        <span>${el.m} amu</span>
                    </div>
                `).join('')}
            </div>
            <div class="chart-card">
                <h3>🪶 Lightest</h3>
                ${light.map(el => `
                    <div class="chart-item" style="border-left-color:${el.c}" data-element='${JSON.stringify(el)}'>
                        <span style="color:${el.c}">${el.num}. ${el.s} - ${el.n}</span>
                        <span>${el.m} amu</span>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
    document.getElementById('charts').innerHTML = html;
    
    document.querySelectorAll('.chart-item').forEach(item => {
        item.addEventListener('click', () => {
            const el = JSON.parse(item.dataset.element);
            showElement(el);
        });
    });
}

// HANDLE ELEMENT CLICK
function handleElementClick(el) {
    if (state.compare.length > 0 && state.compare.length < 2) {
        addToCompare(el);
    } else {
        showElement(el);
    }
}

// SHOW ELEMENT DETAIL
function showElement(el) {
    state.selected = el;
    
    document.getElementById('dSymbol').textContent = el.s;
    document.getElementById('dSymbol').style.color = el.c;
    document.getElementById('dName').textContent = el.n;
    document.getElementById('dCategory').textContent = CATS[el.cat].name;
    document.getElementById('dCategory').style.color = el.c;
    
    // Update favorite button
    const favBtn = document.getElementById('favBtn');
    favBtn.className = state.favorites.includes(el.s) ? 'active' : '';
    
    // Info grid
    document.getElementById('infoGrid').innerHTML = `
        <div class="info-item">
            <div class="label">Atomic Number</div>
            <div class="value" style="color:${el.c}">${el.num}</div>
        </div>
        <div class="info-item">
            <div class="label">Atomic Mass</div>
            <div class="value" style="color:${el.c}">${el.m}</div>
        </div>
        <div class="info-item">
            <div class="label">Group</div>
            <div class="value" style="color:${el.c}">${el.g || 'N/A'}</div>
        </div>
        <div class="info-item">
            <div class="label">Period</div>
            <div class="value" style="color:${el.c}">${el.p}</div>
        </div>
    `;
    
    document.getElementById('factBox').innerHTML = `<strong>💡 ${el.f}</strong>`;
    
    document.getElementById('detailModal').classList.add('active');
    document.body.style.overflow = 'hidden';
    
    switchTab('3d');
    setTimeout(() => render3D(el), 100);
    updateCalc();
}

function closeDetail() {
    document.getElementById('detailModal').classList.remove('active');
    document.body.style.overflow = '';
    if (state.animId) cancelAnimationFrame(state.animId);
}

// TABS
function switchTab(tabName) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
    document.getElementById(`tab${tabName.charAt(0).toUpperCase() + tabName.slice(1)}`).classList.add('active');
}

// 3D RENDERING
function render3D(el) {
    const canvas = document.getElementById('canvas3d');
    if (!canvas) return;
    
    if (state.animId) cancelAnimationFrame(state.animId);
    if (state.renderer) state.renderer.dispose();
    
    // Responsive canvas size
    const size = Math.min(450, window.innerWidth - 80);
    canvas.width = size;
    canvas.height = size;
    
    state.scene = new THREE.Scene();
    state.scene.background = new THREE.Color(state.theme === 'dark' ? 0x0a0a0f : 0xf5f5fa);
    
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 1000);
    camera.position.z = 8 * state.anim.zoom;
    
    state.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    state.renderer.setSize(size, size);
    
    // Lights
    const ambient = new THREE.AmbientLight(0xffffff, 0.5);
    state.scene.add(ambient);
    
    const light1 = new THREE.PointLight(0xffffff, 1.5);
    light1.position.set(5, 5, 5);
    state.scene.add(light1);
    
    const light2 = new THREE.PointLight(el.c, 1.2);
    light2.position.set(-5, -5, 5);
    state.scene.add(light2);
    
    // Nucleus
    const nucleus = new THREE.Mesh(
        new THREE.SphereGeometry(0.8, 32, 32),
        new THREE.MeshPhongMaterial({ 
            color: el.c, 
            emissive: el.c, 
            emissiveIntensity: 0.5,
            shininess: 100
        })
    );
    state.scene.add(nucleus);
    
    // Glow layers
    for (let i = 0; i < 3; i++) {
        const glow = new THREE.Mesh(
            new THREE.SphereGeometry(1 + i * 0.3, 24, 24),
            new THREE.MeshBasicMaterial({ 
                color: el.c, 
                transparent: true, 
                opacity: 0.1 - i * 0.02
            })
        );
        state.scene.add(glow);
        glow.userData = { glow: true, speed: 0.002 - i * 0.0005 };
    }
    
    // Electron shells
    const shells = Math.min(7, el.e.length);
    const radii = [2, 3, 4, 5, 6, 7, 8];
    
    for (let s = 0; s < shells; s++) {
        const r = radii[s];
        
        // Shell ring
        const ring = new THREE.Mesh(
            new THREE.TorusGeometry(r, 0.03, 16, 100),
            new THREE.MeshBasicMaterial({ 
                color: 0x4466aa, 
                transparent: true, 
                opacity: 0.4 
            })
        );
        ring.rotation.x = Math.PI / 2 + s * 0.3;
        ring.rotation.y = s * 0.4;
        state.scene.add(ring);
        ring.userData = { shell: true };
        
        // Electrons
        const elecsInShell = el.e[s];
        for (let e = 0; e < elecsInShell; e++) {
            const elec = new THREE.Mesh(
                new THREE.SphereGeometry(0.15, 16, 16),
                new THREE.MeshPhongMaterial({ 
                    color: 0x00ffff, 
                    emissive: 0x00ffff, 
                    emissiveIntensity: 0.6 
                })
            );
            const angle = (e / elecsInShell) * Math.PI * 2;
            elec.position.set(Math.cos(angle) * r, Math.sin(angle) * r, 0);
            state.scene.add(elec);
            elec.userData = { 
                electron: true, 
                shell: s, 
                angle, 
                r, 
                speed: 0.3 + s * 0.1 
            };
        }
    }
    
    // Animation
    let time = 0;
    function animate() {
        if (!state.anim.paused) {
            state.animId = requestAnimationFrame(animate);
            time += 0.01 * state.anim.speed;
            
            // Nucleus rotation
            nucleus.rotation.y += 0.01 * state.anim.speed;
            nucleus.rotation.x += 0.004 * state.anim.speed;
            
            // Update all objects
            state.scene.children.forEach(obj => {
                if (obj.userData.glow) {
                    obj.rotation.y -= obj.userData.speed * state.anim.speed;
                } else if (obj.userData.shell) {
                    obj.rotation.z += 0.004 * state.anim.speed;
                } else if (obj.userData.electron) {
                    const { shell, angle, r, speed } = obj.userData;
                    const a = angle + time * speed;
                    obj.position.x = Math.cos(a) * r;
                    obj.position.y = Math.sin(a) * r;
                    obj.rotation.y += 0.1 * state.anim.speed;
                }
            });
            
            camera.position.z = 8 * state.anim.zoom;
            state.renderer.render(state.scene, camera);
        }
    }
    animate();
}

// 3D CONTROLS
function togglePause() {
    state.anim.paused = !state.anim.paused;
    document.getElementById('pauseBtn').textContent = state.anim.paused ? '▶' : '⏸';
    if (!state.anim.paused && state.selected) render3D(state.selected);
    toast(state.anim.paused ? 'Paused' : 'Playing');
}

function changeSpeed() {
    state.anim.speed = state.anim.speed === 1 ? 2 : state.anim.speed === 2 ? 0.5 : 1;
    document.getElementById('speedBtn').textContent = state.anim.speed + 'x';
    toast(`Speed: ${state.anim.speed}x`);
}

function toggleZoom() {
    state.anim.zoom = state.anim.zoom === 1 ? 0.7 : state.anim.zoom === 0.7 ? 1.3 : 1;
    const percent = Math.round(state.anim.zoom * 100);
    document.getElementById('zoomBtn').textContent = percent + '%';
    toast(`Zoom: ${percent}%`);
}

// CALCULATOR
function updateCalc() {
    const calc = () => {
        if (!state.selected) return;
        const atoms = parseInt(document.getElementById('atomCount').value) || 1;
        const el = state.selected;
        const protons = el.num * atoms;
        const electrons = el.num * atoms;
        const neutrons = Math.round((el.m - el.num) * atoms);
        
        document.getElementById('calcResults').innerHTML = `
            <div class="calc-row"><strong>Protons:</strong> ${protons.toLocaleString()}</div>
            <div class="calc-row"><strong>Electrons:</strong> ${electrons.toLocaleString()}</div>
            <div class="calc-row"><strong>Neutrons:</strong> ${neutrons.toLocaleString()}</div>
            <div class="calc-row"><strong>Total Particles:</strong> ${(protons + electrons + neutrons).toLocaleString()}</div>
        `;
    };
    
    calc();
    document.getElementById('atomCount').oninput = calc;
}

// SPEECH
function speak() {
    if (!state.selected || !('speechSynthesis' in window)) {
        toast('Speech not supported');
        return;
    }
    const utterance = new SpeechSynthesisUtterance(state.selected.n);
    utterance.rate = 0.8;
    speechSynthesis.speak(utterance);
    toast('🔊 ' + state.selected.n);
}

// FAVORITES
function toggleFav() {
    if (!state.selected) return;
    const idx = state.favorites.indexOf(state.selected.s);
    if (idx > -1) {
        state.favorites.splice(idx, 1);
        toast('Removed from favorites');
    } else {
        state.favorites.push(state.selected.s);
        toast('Added to favorites ⭐');
        playSound();
    }
    localStorage.setItem('ptFavorites', JSON.stringify(state.favorites));
    document.getElementById('favBtn').className = idx > -1 ? '' : 'active';
}

function toggleFavorites() {
    document.getElementById('favPanel').classList.toggle('active');
    updateFavList();
}

function closeFavorites() {
    document.getElementById('favPanel').classList.remove('active');
}

function updateFavList() {
    const list = document.getElementById('favList');
    if (state.favorites.length === 0) {
        list.innerHTML = '<p style="text-align:center;opacity:0.6;padding:2rem;">No favorites yet</p>';
        return;
    }
    
    list.innerHTML = state.favorites.map(s => {
        const el = ELEMENTS.find(e => e.s === s);
        if (!el) return '';
        return `
            <div class="fav-item" style="border-left-color:${el.c}" data-element='${JSON.stringify(el)}'>
                <span style="color:${el.c}">${el.s} - ${el.n}</span>
                <button class="fav-remove" onclick="removeFav('${s}')">×</button>
            </div>
        `;
    }).join('');
    
    document.querySelectorAll('.fav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            if (!e.target.classList.contains('fav-remove')) {
                const el = JSON.parse(item.dataset.element);
                showElement(el);
            }
        });
    });
}

function removeFav(symbol) {
    state.favorites = state.favorites.filter(s => s !== symbol);
    localStorage.setItem('ptFavorites', JSON.stringify(state.favorites));
    updateFavList();
    toast('Removed');
}

// COMPARE
function toggleCompare() {
    state.compare = [];
    document.getElementById('compareModal').classList.add('active');
    document.body.style.overflow = 'hidden';
    document.getElementById('comp1').innerHTML = '<p>Click Element 1</p>';
    document.getElementById('comp2').innerHTML = '<p>Click Element 2</p>';
    document.getElementById('compDetails').innerHTML = '';
    toast('Click 2 elements to compare');
}

function addToCompare(el) {
    if (state.compare.length < 2) {
        state.compare.push(el);
        const idx = state.compare.length;
        document.getElementById(`comp${idx}`).innerHTML = `
            <h3 style="color:${el.c}">${el.s}</h3>
            <p>${el.n}</p>
            <p>Mass: ${el.m}</p>
            <p>Number: ${el.num}</p>
            <p>Reactivity: ${el.r}/10</p>
        `;
        
        if (state.compare.length === 2) {
            const [a, b] = state.compare;
            document.getElementById('compDetails').innerHTML = `
                <h3 style="text-align:center;margin:1rem 0;color:var(--accent)">Comparison</h3>
                <div class="calc-row"><strong>Mass Difference:</strong> ${Math.abs(a.m - b.m).toFixed(2)} amu</div>
                <div class="calc-row"><strong>Number Difference:</strong> ${Math.abs(a.num - b.num)}</div>
                <div class="calc-row"><strong>Reactivity:</strong> ${a.s}=${a.r}/10 vs ${b.s}=${b.r}/10</div>
                <div class="calc-row"><strong>Heavier:</strong> ${a.m > b.m ? a.n : b.n}</div>
            `;
            toast('Comparison complete!');
        }
    }
}

function closeCompare() {
    document.getElementById('compareModal').classList.remove('active');
    document.body.style.overflow = '';
    state.compare = [];
}

// QUIZ
function openQuiz() {
    state.quiz = { score: 0, num: 0, level: 'easy', timer: null };
    document.getElementById('quizModal').classList.add('active');
    document.body.style.overflow = 'hidden';
    document.getElementById('qScore').textContent = '0';
    nextQ();
}

function nextQ() {
    state.quiz.num++;
    if (state.quiz.num > 10) {
        if (state.quiz.timer) clearInterval(state.quiz.timer);
        const percent = (state.quiz.score / 10) * 100;
        const msg = percent >= 80 ? 'Excellent! 🌟' : percent >= 60 ? 'Good! 👍' : 'Keep trying! 💪';
        toast(`Quiz Complete! Score: ${state.quiz.score}/10 (${percent}%) ${msg}`);
        closeQuiz();
        return;
    }
    
    const correct = ELEMENTS[Math.floor(Math.random() * ELEMENTS.length)];
    const types = ['symbol', 'name', 'number'];
    const type = types[Math.floor(Math.random() * types.length)];
    
    let question, correctAnswer;
    if (type === 'symbol') {
        question = `What is the symbol for ${correct.n}?`;
        correctAnswer = correct.s;
    } else if (type === 'name') {
        question = `What element is ${correct.s}?`;
        correctAnswer = correct.n;
    } else {
        question = `What is the atomic number of ${correct.n}?`;
        correctAnswer = correct.num.toString();
    }
    
    document.getElementById('quizQ').textContent = question;
    
    const options = [correctAnswer];
    while (options.length < 4) {
        const rand = ELEMENTS[Math.floor(Math.random() * ELEMENTS.length)];
        let opt = type === 'symbol' ? rand.s : type === 'name' ? rand.n : rand.num.toString();
        if (!options.includes(opt)) options.push(opt);
    }
    options.sort(() => Math.random() - 0.5);
    
    document.getElementById('quizOpts').innerHTML = options.map(opt => `
        <button data-answer="${opt}" data-correct="${correctAnswer}">${opt}</button>
    `).join('');
    
    document.getElementById('qNext').classList.remove('show');
    
    document.querySelectorAll('#quizOpts button').forEach(btn => {
        btn.addEventListener('click', () => checkQuizAnswer(btn));
    });
    
    // Timer
    if (state.quiz.timer) clearInterval(state.quiz.timer);
    let timeLeft = state.quiz.level === 'easy' ? 30 : state.quiz.level === 'medium' ? 20 : 15;
    document.getElementById('qTime').textContent = timeLeft;
    
    state.quiz.timer = setInterval(() => {
        timeLeft--;
        document.getElementById('qTime').textContent = timeLeft;
        if (timeLeft <= 0) {
            clearInterval(state.quiz.timer);
            toast('Time up! ⏰');
            document.getElementById('qNext').classList.add('show');
        }
    }, 1000);
}

function checkQuizAnswer(btn) {
    if (state.quiz.timer) clearInterval(state.quiz.timer);
    
    const selected = btn.dataset.answer;
    const correct = btn.dataset.correct;
    
    document.querySelectorAll('#quizOpts button').forEach(b => {
        b.disabled = true;
        b.style.opacity = '0.5';
    });
    
    if (selected === correct) {
        state.quiz.score++;
        document.getElementById('qScore').textContent = state.quiz.score;
        btn.style.background = 'var(--success)';
        btn.style.color = 'white';
        btn.style.opacity = '1';
        toast('Correct! ✓');
        playSound();
    } else {
        btn.style.background = 'var(--error)';
        btn.style.color = 'white';
        btn.style.opacity = '1';
        toast(`Wrong! Answer: ${correct}`);
    }
    
    document.getElementById('qNext').classList.add('show');
}

function closeQuiz() {
    document.getElementById('quizModal').classList.remove('active');
    document.body.style.overflow = '';
    if (state.quiz.timer) clearInterval(state.quiz.timer);
}

// TRENDS
function openTrends() {
    document.getElementById('trendsModal').classList.add('active');
    document.body.style.overflow = 'hidden';
    setTimeout(() => showTrend('mass'), 100);
}

function showTrend(type) {
    document.querySelectorAll('.trend-btn').forEach(b => b.classList.remove('active'));
    event.target.classList.add('active');
    
    const canvas = document.getElementById('trendCanvas');
    const ctx = canvas.getContext('2d');
    
    // Responsive canvas
    const width = Math.min(800, window.innerWidth - 60);
    canvas.width = width;
    canvas.height = 300;
    
    ctx.clearRect(0, 0, width, 300);
    
    const data = ELEMENTS.slice(0, 20);
    const barWidth = width / data.length;
    const maxVal = Math.max(...data.map(el => type === 'mass' ? el.m : el.r));
    
    data.forEach((el, i) => {
        const val = type === 'mass' ? el.m : el.r;
        const height = (val / maxVal) * 250;
        
        ctx.fillStyle = el.c;
        ctx.fillRect(i * barWidth + 5, 300 - height - 30, barWidth - 10, height);
        
        ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--text');
        ctx.font = '12px Orbitron';
        ctx.textAlign = 'center';
        ctx.fillText(el.s, i * barWidth + barWidth / 2, 290);
    });
}

function closeTrends() {
    document.getElementById('trendsModal').classList.remove('active');
    document.body.style.overflow = '';
}

// TIMELINE
function openTimeline() {
    document.getElementById('timelineModal').classList.add('active');
    document.body.style.overflow = 'hidden';
    
    const timeline = {
        'Ancient': ['Cu','Ag','Au','Fe','S','C','Pb','Sn','Hg'],
        '1669': ['P'],
        '1735': ['Co'],
        '1751': ['Ni'],
        '1766': ['H'],
        '1774': ['O','Cl','Mn'],
        '1789': ['Zr','U'],
        '1807': ['Na','K'],
        '1808': ['Ca','Mg','B','Ba'],
        '1811': ['I'],
        '1817': ['Li','Se','Cd'],
        '1823': ['Si'],
        '1825': ['Al','Br'],
        '1839': ['La'],
        '1843': ['Er'],
        '1844': ['Ru'],
        '1860': ['Cs','Rb'],
        '1861': ['Tl'],
        '1863': ['In'],
        '1868': ['He'],
        '1875': ['Ga'],
        '1878': ['Yb'],
        '1879': ['Tb','Sm'],
        '1880': ['Gd'],
        '1885': ['Pr','Nd'],
        '1886': ['F','Ge','Dy'],
        '1894': ['Ar'],
        '1898': ['Kr','Ne','Xe','Rn','Po','Ra'],
        '1899': ['Ac'],
        '1901': ['Eu'],
        '1907': ['Lu'],
        '1913': ['Pa'],
        '1923': ['Hf'],
        '1925': ['Re'],
        '1937': ['Tc'],
        '1939': ['Fr'],
        '1940': ['Np','Pu','At'],
        '1944': ['Am','Cm'],
        '1949': ['Bk','Cf'],
        '1952': ['Es','Fm'],
        '1955': ['Md'],
        '1958': ['No'],
        '1961': ['Lr'],
        '1964': ['Rf'],
        '1967': ['Db'],
        '1974': ['Sg'],
        '1981': ['Bh'],
        '1984': ['Hs','Mt'],
        '1994': ['Ds','Rg'],
        '1996': ['Cn'],
        '2003': ['Nh','Fl'],
        '2010': ['Mc','Lv'],
        '2016': ['Ts','Og']
    };
    
    const html = Object.entries(timeline).map(([year, syms]) => `
        <div class="timeline-item">
            <div class="timeline-year">${year}</div>
            <div class="timeline-elements">
                ${syms.map(s => {
                    const el = ELEMENTS.find(e => e.s === s);
                    if (!el) return '';
                    return `
                        <div class="timeline-el" 
                             style="border-color:${el.c};color:${el.c}"
                             data-element='${JSON.stringify(el)}'>
                            ${s}
                        </div>
                    `;
                }).join('')}
            </div>
        </div>
    `).join('');
    
    document.getElementById('timeline').innerHTML = html;
    
    document.querySelectorAll('.timeline-el').forEach(elem => {
        elem.addEventListener('click', () => {
            const el = JSON.parse(elem.dataset.element);
            closeTimeline();
            setTimeout(() => showElement(el), 300);
        });
    });
}

function closeTimeline() {
    document.getElementById('timelineModal').classList.remove('active');
    document.body.style.overflow = '';
}

// MENU
function toggleMenu() {
    document.getElementById('sideMenu').classList.toggle('active');
}

function closeMenu() {
    document.getElementById('sideMenu').classList.remove('active');
}

// THEME
function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('ptTheme', state.theme);
    applyTheme();
    if (state.selected) render3D(state.selected);
}

// SOUND
function toggleSound() {
    state.sound = !state.sound;
    localStorage.setItem('ptSound', state.sound);
    const btn = document.getElementById('soundBtnDesktop');
    if (btn) btn.textContent = (state.sound ? '🔊' : '🔇') + ' Sound';
    toast(state.sound ? 'Sound ON 🔊' : 'Sound OFF 🔇');
}

function playSound() {
    if (!state.sound) return;
    const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBTGH0fPTgjMGHm7A7+OZUQ0OVqzn77BdGAg+ltryxnMpBSx+zPLaizsIGGS57OihUhENTKXh8bllHAU2jdXy0H0vBSh3yPDbkUELFFus5vGsWhYKQ5zd8sFsIgUuhM/z14U1Bhxqvu7mnFINDlOo5O+zYBoGPJPY88p1KwUme8rx3I4+CRZituv');
    audio.volume = 0.3;
    audio.play().catch(() => {});
}

// SEARCH
function setupSearch() {
    const search = document.getElementById('search');
    if (!search) return;
    
    search.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        if (!query) {
            document.querySelectorAll('.element').forEach(el => el.classList.remove('dimmed'));
            return;
        }
        
        document.querySelectorAll('.element').forEach(elem => {
            const el = JSON.parse(elem.dataset.element);
            const matches = el.n.toLowerCase().includes(query) || 
                          el.s.toLowerCase().includes(query) ||
                          el.num.toString().includes(query);
            elem.classList.toggle('dimmed', !matches);
        });
    });
}

// UTILITIES
function showRandom() {
    const el = ELEMENTS[Math.floor(Math.random() * ELEMENTS.length)];
    showElement(el);
}

function resetAll() {
    state.category = null;
    const search = document.getElementById('search');
    if (search) search.value = '';
    document.querySelectorAll('.element').forEach(el => el.classList.remove('dimmed'));
    renderTable();
    renderCategories();
    toast('Reset complete!');
}

function toast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 3000);
}

// EVENT LISTENERS
function setupEvents() {
    // Menu
    document.getElementById('menuBtn')?.addEventListener('click', toggleMenu);
    document.getElementById('menuClose')?.addEventListener('click', closeMenu);
    
    // Theme
    document.getElementById('themeBtn')?.addEventListener('click', toggleTheme);
    document.getElementById('themeBtnMobile')?.addEventListener('click', toggleTheme);
    
    // Tabs
    document.querySelectorAll('.tab').forEach(tab => {
        tab.addEventListener('click', () => switchTab(tab.dataset.tab));
    });
    
    // Quiz difficulty
    document.querySelectorAll('.diff').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.diff').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.quiz.level = btn.dataset.level;
        });
    });
    
    // Search
    setupSearch();
    
    // Keyboard
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeDetail();
            closeQuiz();
            closeCompare();
            closeTrends();
            closeTimeline();
            closeFavorites();
            closeMenu();
        }
    });
    
    // Resize
    window.addEventListener('resize', () => {
        if (state.selected && document.getElementById('detailModal').classList.contains('active')) {
            render3D(state.selected);
        }
    });
}

console.log('✅ Periodic Table Loaded Successfully!');
console.log('📊 All 118 Elements Available');
console.log('🎨 Mobile & Desktop Optimized');
