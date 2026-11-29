document.addEventListener('DOMContentLoaded', () => {
    const frameEl = document.getElementById('derma-frame');
    const frameBody = document.getElementById('frame-body');
    const canvasArea = document.querySelector('.canvas-area');
    const snapToggle = document.getElementById('snap-to-grid');
    
    const inputs = {
        type: document.getElementById('prop-type'),
        varname: document.getElementById('prop-varname'),
        x: document.getElementById('prop-x'),
        y: document.getElementById('prop-y'),
        w: document.getElementById('prop-w'),
        h: document.getElementById('prop-h'),
        text: document.getElementById('prop-text'),
        image: document.getElementById('prop-image'),
        min: document.getElementById('prop-min'),
        max: document.getElementById('prop-max'),
        color: document.getElementById('prop-color')
    };

    const groups = {
        text: document.getElementById('group-text'),
        image: document.getElementById('group-image'),
        slider: document.getElementById('group-slider'),
        color: document.getElementById('group-color')
    };

    const btnDelete = document.getElementById('btn-delete-el');
    const modal = document.getElementById('code-modal');
    const gluaOutput = document.getElementById('glua-output');

    const DEFAULTS = {
        DLabel: { w: 120, h: 25, text: 'Label', color: '#ffffff', align: 'left', fontFamily: 'DermaDefault', fontSize: 14, outline: false },
        DButton: { w: 120, h: 30, text: 'Button', color: '#222222', align: 'center', fontFamily: 'DermaDefault', fontSize: 14, outline: false, customBtn: false, btnBg: '#1194f0', btnHover: '#2da5f8', btnRadius: 4, borderW: 0, borderCol: '#ffffff' },
        DPanel: { w: 150, h: 100, text: '', color: '#14161a', borderW: 0, borderCol: '#3d4450' },
        DScrollPanel: { w: 200, h: 160, text: '', color: '#0f1115', borderW: 0, borderCol: '#3d4450' },
        DImage: { w: 64, h: 64, text: '', image: 'icon16/star.png', color: '#ffffff' },
        DNumSlider: { w: 200, h: 30, text: 'Slider', min: 0, max: 100, color: '#ffffff', align: 'left', fontFamily: 'DermaDefault', fontSize: 14, outline: false },
        DCheckBoxLabel: { w: 150, h: 20, text: 'Checkbox', color: '#ffffff', align: 'left', fontFamily: 'DermaDefault', fontSize: 14, outline: false },
        DTextEntry: { w: 160, h: 25, text: '', color: '#222222', align: 'left', fontFamily: 'DermaDefault', fontSize: 14, outline: false },
        DComboBox: { w: 160, h: 26, text: 'Выберите...', choices: 'Вариант 1, Вариант 2, Вариант 3', color: '#222222', align: 'left', fontFamily: 'DermaDefault', fontSize: 14, outline: false },
        DModelPanel: { w: 160, h: 180, text: '', model: 'models/player/kleiner.mdl', fov: 45, color: '#ffffff' },
        DProgress: { w: 200, h: 20, text: '', progressVal: 65, fillCol: '#1194f0', bgCol: '#14161a', radius: 4, borderW: 0, borderCol: '#3d4450', color: '#1194f0' },
        DPropertySheet: { w: 300, h: 200, text: '', tabs: 'Главная, Настройки, Инфо', activeTab: 0, color: '#1c2026' }
    };


    let state = {
        frame: { id: 'frame', type: 'DFrame', varname: 'MainFrame', x: 0, y: 0, w: 500, h: 350, text: 'Derma Window', bg: '#22262c', headerBg: '#1e6fb8', alpha: 240, radius: 4, blur: false, blurAmt: 4, borderW: 0, borderCol: '#1194f0', anchor: 'center', invisible: false, draggable: true, closeBtn: true, mouseInput: true, keyboardInput: true },
        anim: { type: 'none', dir: 'bottom', time: 0.4, cardRandom: true, cardAngle: 8 },
        elements: [],
        selectedId: 'frame',
        counter: 1
        
    };

    const snap = (val) => snapToggle.checked ? Math.round(val / 10) * 10 : Math.round(val);
    const getSelected = () => state.selectedId === 'frame' ? state.frame : state.elements.find(e => e.id === state.selectedId);

    // Добавление нового элемента
    document.querySelectorAll('.comp-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const type = btn.dataset.type;
            const def = DEFAULTS[type];
            const elData = {
                id: 'el_' + Date.now(),
                parentId: 'frame',
                type,
                varname: type.slice(1) + state.counter++,
                x: 20, y: 20,
                dock: 'NODOCK',
                dockMargin: 5,
                ...def
            };


            state.elements.push(elData);
            renderElement(elData);
            selectItem(elData.id);
        });
    });

    // Отрисовка элемента на холсте с учётом родителя (MainFrame или DPanel)
    function renderElement(data) {
        const div = document.createElement('div');
        div.className = `derma-el el-${data.type}`;
        div.dataset.id = data.id;
        div.innerHTML = getInnerHTML(data) + `<div class="resize-handle" data-target="${data.id}"></div>`;

        let parentContainer = frameBody;
        if (data.parentId !== 'frame') {
            const pEl = frameBody.querySelector(`[data-id="${data.parentId}"]`);
            if (pEl) parentContainer = pEl.querySelector('.sheet-body') || pEl;
        }
        parentContainer.appendChild(div);
        updateElementDOM(div, data);
        renderHierarchy();
    }




    function getInnerHTML(data) {
        if (data.type === 'DNumSlider') return `<span>${data.text}</span><div class="slider-track"><div class="slider-knob"></div></div>`;
        if (data.type === 'DCheckBoxLabel') return `<span class="checkbox-box">✓</span><span>${data.text}</span>`;
        if (data.type === 'DImage') return `<span>${data.image || 'icon16/star.png'}</span>`;
        if (data.type === 'DComboBox') return `<span>${data.text || 'Выберите...'}</span><span class="combo-arrow">▼</span>`;
        if (data.type === 'DModelPanel') return `<span class="model-badge">[3D MODEL]</span><span class="model-path-label">${data.model}</span>`;
        if (data.type === 'DProgress') return `<div class="progress-fill" style="width: ${data.progressVal ?? 65}%; background-color: ${data.fillCol || '#1194f0'}; border-radius: ${data.radius ?? 4}px;"></div>`;
        if (data.type === 'DPropertySheet') {
            const tabNames = (data.tabs || 'Главная, Настройки').split(',').map(s => s.trim()).filter(Boolean);
            const activeIdx = Math.min(data.activeTab || 0, Math.max(0, tabNames.length - 1));
            const tabsHtml = tabNames.map((name, idx) =>
                `<div class="sheet-tab-btn${idx === activeIdx ? ' active' : ''}" data-tab-idx="${idx}">${name}</div>`
            ).join('');
            return `<div class="sheet-tabs-bar">${tabsHtml}</div><div class="sheet-body"></div>`;
        }
        return `<span>${data.text}</span>`;
    }

    // Пересчёт координат всех дочерних элементов контейнера (честный Dock-стек как в GMod)
    function recalculateLayout(parentId) {
        let top = 0, bottom = 0, left = 0, right = 0;
        const parentObj = parentId === 'frame' ? null : state.elements.find(e => e.id === parentId);
        const isSheetParent = parentObj && parentObj.type === 'DPropertySheet';
        const activeTab = isSheetParent ? (parentObj.activeTab || 0) : 0;

        const children = state.elements.filter(e => e.parentId === parentId);

        children.forEach((data, idx) => {
            const div = frameBody.querySelector(`[data-id="${data.id}"]`);
            if (!div) return;

            if (isSheetParent) {
                const elTab = data.tabIndex || 0;
                div.style.display = (elTab === activeTab) ? '' : 'none';
                if (elTab !== activeTab) return;
            } else {
                div.style.display = '';
            }
            
            div.style.zIndex = idx + 1;
            const m = Number(data.dockMargin) || 0;
            const w = Number(data.w) || 50;
            const h = Number(data.h) || 25;

            div.style.left = '';
            div.style.right = '';
            div.style.top = '';
            div.style.bottom = '';
            div.style.width = '';
            div.style.height = '';

            if (data.dock === 'TOP') {
                div.style.left = (left + m) + 'px';
                div.style.right = (right + m) + 'px';
                div.style.top = (top + m) + 'px';
                div.style.height = h + 'px';
                top += h + m * 2;
            } else if (data.dock === 'BOTTOM') {
                div.style.left = (left + m) + 'px';
                div.style.right = (right + m) + 'px';
                div.style.bottom = (bottom + m) + 'px';
                div.style.height = h + 'px';
                bottom += h + m * 2;
            } else if (data.dock === 'LEFT') {
                div.style.left = (left + m) + 'px';
                div.style.top = (top + m) + 'px';
                div.style.bottom = (bottom + m) + 'px';
                div.style.width = w + 'px';
                left += w + m * 2;
            } else if (data.dock === 'RIGHT') {
                div.style.right = (right + m) + 'px';
                div.style.top = (top + m) + 'px';
                div.style.bottom = (bottom + m) + 'px';
                div.style.width = w + 'px';
                right += w + m * 2;
            } else if (data.dock === 'FILL') {
                div.style.left = (left + m) + 'px';
                div.style.right = (right + m) + 'px';
                div.style.top = (top + m) + 'px';
                div.style.bottom = (bottom + m) + 'px';
            } else {
                div.style.left = (Number(data.x) || 0) + 'px';
                div.style.top = (Number(data.y) || 0) + 'px';
                div.style.width = w + 'px';
                div.style.height = h + 'px';
            }

            if (data.type === 'DPanel' || data.type === 'DScrollPanel') {
                div.style.backgroundColor = data.color;
            } else if (data.type !== 'DImage') {
                div.style.color = data.color;
            }

            div.style.border = '';
            if ((data.type === 'DPanel' || data.type === 'DScrollPanel') && data.borderW > 0) {
                div.style.border = `${data.borderW}px solid ${data.borderCol || '#3d4450'}`;
            }

            if (data.type === 'DProgress') {
                div.style.backgroundColor = data.bgCol || '#14161a';
                div.style.setProperty('border-radius', (data.radius ?? 4) + 'px', 'important');
                if (data.borderW > 0) {
                    div.style.border = `${data.borderW}px solid ${data.borderCol || '#3d4450'}`;
                }
            }



            div.classList.remove('custom-btn');
            div.style.borderRadius = '';
            if (data.type === 'DButton' && data.customBtn) {
                div.classList.add('custom-btn');
                div.style.setProperty('--btn-bg', data.btnBg || '#1194f0');
                div.style.setProperty('--btn-hover', data.btnHover || '#2da5f8');
                div.style.borderRadius = (data.btnRadius ?? 4) + 'px';
                if (data.borderW > 0) {
                    div.style.border = `${data.borderW}px solid ${data.borderCol || '#ffffff'}`;
                }
            }

            const textTypes = ['DLabel', 'DButton', 'DNumSlider', 'DCheckBoxLabel', 'DTextEntry', 'DComboBox'];
            div.classList.remove('align-left', 'align-center', 'align-right', 'text-outline');
            if (textTypes.includes(data.type)) {
                div.classList.add(`align-${data.align || 'left'}`);
                if (data.outline) div.classList.add('text-outline');
                const family = (data.fontFamily && data.fontFamily !== 'DermaDefault') ? data.fontFamily : 'Tahoma, sans-serif';
                div.style.fontFamily = family;
                div.style.fontSize = (data.fontSize || 14) + 'px';
            }

            const handle = div.querySelector('.resize-handle');
            const isContainer = ['DPanel', 'DScrollPanel', 'DPropertySheet'].includes(data.type);
            if (!isContainer) {
                div.innerHTML = getInnerHTML(data);
                if (handle) div.appendChild(handle);
            } 
            else if (data.type === 'DPropertySheet') {
                const bar = div.querySelector('.sheet-tabs-bar');
                if (bar) {
                    const tabNames = (data.tabs || 'Главная, Настройки').split(',').map(s => s.trim()).filter(Boolean);
                    const curTab = Math.min(data.activeTab || 0, Math.max(0, tabNames.length - 1));
                    bar.innerHTML = tabNames.map((name, i) =>
                        `<div class="sheet-tab-btn${i === curTab ? ' active' : ''}" data-tab-idx="${i}">${name}</div>`
                    ).join('');
                    bar.querySelectorAll('.sheet-tab-btn').forEach(btn => {
                        btn.addEventListener('mousedown', (ev) => {
                            ev.stopPropagation();
                            data.activeTab = Number(btn.dataset.tabIdx);
                            selectItem(data.id);
                            recalculateLayout(data.id);
                        });
                    });
                }
            }

            if (isContainer) {
                recalculateLayout(data.id);
            }
        });
    }


    function updateElementDOM(div, data) {
        recalculateLayout(data ? data.parentId : 'frame');
    }

    // ===== Дерево слоёв (Hierarchy) с сортировкой и вложением =====
    const treeEl = document.getElementById('hierarchy-tree');
    let draggedLayerId = null;

    function renderHierarchy() {
        if (!treeEl) return;
        treeEl.innerHTML = '';

        function appendNode(item, depth) {
            const isFrame = item.id === 'frame';
            const canAcceptChildren = isFrame || ['DPanel', 'DScrollPanel', 'DPropertySheet'].includes(item.type);
            const li = document.createElement('li');
            li.className = 'tree-item' + (state.selectedId === item.id ? ' active' : '');
            li.style.paddingLeft = (8 + depth * 14) + 'px';
            li.draggable = !isFrame;

            let tabTag = '';
            if (!isFrame && item.parentId !== 'frame') {
                const pObj = state.elements.find(e => e.id === item.parentId);
                if (pObj && pObj.type === 'DPropertySheet') {
                    const tIdx = item.tabIndex || 0;
                    const tNames = (pObj.tabs || '').split(',').map(s => s.trim()).filter(Boolean);
                    tabTag = `<span class="tree-badge" style="color: #f39c12;">#${tIdx + 1} ${tNames[tIdx] || ''}</span>`;
                }
            }

            li.innerHTML = `
                <div class="tree-item-left">
                    <span class="tree-badge">${item.type.slice(1)}</span>
                    ${tabTag}
                    <span class="tree-name">${item.varname}</span>
                </div>
                ${!isFrame ? '<button class="tree-del-btn" title="Удалить">✕</button>' : ''}
            `;


            li.addEventListener('click', (e) => {
                if (e.target.closest('.tree-del-btn') || e.target.tagName === 'INPUT') return;
                selectItem(item.id);
            });

            const nameSpan = li.querySelector('.tree-name');
            nameSpan.addEventListener('dblclick', (e) => {
                e.stopPropagation();
                const inp = document.createElement('input');
                inp.className = 'tree-rename-input';
                inp.value = item.varname;
                nameSpan.replaceWith(inp);
                inp.focus();
                inp.select();

                const saveName = () => {
                    const clean = inp.value.trim().replace(/[^a-zA-Z0-9_]/g, '');
                    if (clean) item.varname = clean;
                    if (state.selectedId === item.id) inputs.varname.value = item.varname;
                    renderHierarchy();
                };
                inp.addEventListener('blur', saveName);
                inp.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') saveName(); });
            });

            if (!isFrame) {
                li.querySelector('.tree-del-btn').addEventListener('click', (e) => {
                    e.stopPropagation();
                    deleteElementById(item.id);
                });
                li.addEventListener('dragstart', () => { draggedLayerId = item.id; });
            }

            li.addEventListener('dragover', (e) => {
                if (!draggedLayerId || draggedLayerId === item.id) return;
                e.preventDefault();
                li.classList.remove('drag-over', 'drag-over-top', 'drag-over-bottom');

                const rect = li.getBoundingClientRect();
                const relY = e.clientY - rect.top;

                if (isFrame) {
                    li.dataset.dropMode = 'into';
                    li.classList.add('drag-over');
                } else if (canAcceptChildren && relY > rect.height * 0.28 && relY < rect.height * 0.72) {
                    li.dataset.dropMode = 'into';
                    li.classList.add('drag-over');
                } else if (relY <= rect.height * 0.5) {
                    li.dataset.dropMode = 'before';
                    li.classList.add('drag-over-top');
                } else {
                    li.dataset.dropMode = 'after';
                    li.classList.add('drag-over-bottom');
                }
            });

            li.addEventListener('dragleave', () => {


                li.classList.remove('drag-over', 'drag-over-top', 'drag-over-bottom');
            });

            li.addEventListener('drop', (e) => {
                e.preventDefault();
                const mode = li.dataset.dropMode || 'into';
                li.classList.remove('drag-over', 'drag-over-top', 'drag-over-bottom');
                if (!draggedLayerId || draggedLayerId === item.id) return;
                moveLayer(draggedLayerId, item.id, mode);
                draggedLayerId = null;
            });

            treeEl.appendChild(li);
            state.elements.filter(el => el.parentId === item.id).forEach(child => appendNode(child, depth + 1));
        }

        appendNode(state.frame, 0);
    }

    function moveLayer(dragId, targetId, mode) {
        const dragEl = state.elements.find(e => e.id === dragId);
        const targetEl = targetId === 'frame' ? state.frame : state.elements.find(e => e.id === targetId);
        if (!dragEl || !targetEl) return;

        const newParentId = (mode === 'into') ? targetId : targetEl.parentId;

        let check = newParentId;
        while (check !== 'frame') {
            if (check === dragId) return;
            const p = state.elements.find(e => e.id === check);
            check = p ? p.parentId : 'frame';
        }

        const oldParentId = dragEl.parentId;
        state.elements = state.elements.filter(e => e.id !== dragId);
        dragEl.parentId = newParentId;

        if (mode === 'into') {
            state.elements.push(dragEl);
            if (oldParentId !== newParentId) { dragEl.x = 10; dragEl.y = 10; }
            if (targetEl.type === 'DPropertySheet') {
                dragEl.tabIndex = targetEl.activeTab || 0;
            } else {
                delete dragEl.tabIndex;
            }
        } else {
            const targetIdx = state.elements.findIndex(e => e.id === targetId);
            const insertIdx = mode === 'before' ? targetIdx : targetIdx + 1;
            state.elements.splice(insertIdx, 0, dragEl);
            if (targetEl.parentId !== 'frame') {
                const pObj = state.elements.find(e => e.id === targetEl.parentId);
                if (pObj && pObj.type === 'DPropertySheet') dragEl.tabIndex = targetEl.tabIndex || 0;
            } else {
                delete dragEl.tabIndex;
            }
        }

        const domEl = frameBody.querySelector(`[data-id="${dragId}"]`);
        let targetContainer = frameBody;
        if (newParentId !== 'frame') {
            const pEl = frameBody.querySelector(`[data-id="${newParentId}"]`);
            if (pEl) targetContainer = pEl.querySelector('.sheet-body') || pEl;
        }
        if (domEl) targetContainer.appendChild(domEl);

        recalculateLayout(oldParentId);
        if (newParentId !== oldParentId) recalculateLayout(newParentId);
        selectItem(dragId);
    }


    function deleteElementById(id) {
        if (id === 'frame') return;
        // Удаляем сам элемент и всех его вложенных потомков
        const toDelete = new Set([id]);
        let added = true;
        while (added) {
            added = false;
            state.elements.forEach(e => {
                if (!toDelete.has(e.id) && toDelete.has(e.parentId)) {
                    toDelete.add(e.id);
                    added = true;
                }
            });
        }
        toDelete.forEach(delId => frameBody.querySelector(`[data-id="${delId}"]`)?.remove());
        state.elements = state.elements.filter(e => !toDelete.has(e.id));
        recalculateLayout('frame');
        selectItem('frame');
    }



    // Выбор элемента и обновление панели свойств
    function selectItem(id) {
        state.selectedId = id;
        document.querySelectorAll('.selected').forEach(el => el.classList.remove('selected'));
        const target = id === 'frame' ? frameEl : frameBody.querySelector(`[data-id="${id}"]`);
        if (target) target.classList.add('selected');

        const data = getSelected();
        if (!data) return;

        inputs.type.value = data.type;
        inputs.varname.value = data.varname;
        inputs.x.value = data.x;
        inputs.y.value = data.y;
        inputs.w.value = data.w;
        inputs.h.value = data.h;
        inputs.text.value = data.text || '';
        inputs.image.value = data.image || '';
        inputs.min.value = data.min ?? 0;
        inputs.max.value = data.max ?? 100;
        inputs.color.value = data.color || '#ffffff';

        const isFrame = id === 'frame';
        inputs.x.disabled = isFrame && data.anchor !== 'custom';
        inputs.y.disabled = isFrame && data.anchor !== 'custom';

        btnDelete.classList.toggle('hidden', isFrame);
        document.getElementById('btn-duplicate-el').classList.toggle('hidden', isFrame);

        const isSheet = !isFrame && data.type === 'DPropertySheet';
        document.getElementById('group-tabs').classList.toggle('hidden', !isSheet);
        if (isSheet) {
            const tabsInp = document.getElementById('prop-tabs-list');
            const activeSel = document.getElementById('prop-active-tab');
            tabsInp.value = data.tabs || 'Главная, Настройки, Инфо';
            const tabNames = tabsInp.value.split(',').map(s => s.trim()).filter(Boolean);
            activeSel.innerHTML = tabNames.map((n, i) => `<option value="${i}">${i + 1}. ${n}</option>`).join('');
            activeSel.value = Math.min(data.activeTab || 0, Math.max(0, tabNames.length - 1));
        }


        if (isFrame) {
            frameBlurCheck.checked = Boolean(data.blur);
            document.getElementById('frame-blur-wrap').classList.toggle('hidden', !data.blur);
            frameBlurAmtInput.value = data.blurAmt || 4;
            document.getElementById('frame-blur-val').textContent = data.blurAmt || 4;
            frameBorderWInput.value = data.borderW || 0;
            frameBorderColInput.value = data.borderCol || '#1194f0';

            if (frameAnchorSelect) frameAnchorSelect.value = data.anchor || 'center';
            if (frameInvisibleCheck) frameInvisibleCheck.checked = Boolean(data.invisible);
            if (frameDraggableCheck) frameDraggableCheck.checked = data.draggable !== false;
            if (frameCloseBtnCheck) frameCloseBtnCheck.checked = data.closeBtn !== false;
            if (frameMouseCheck) frameMouseCheck.checked = data.mouseInput !== false;
            if (frameKeyboardCheck) frameKeyboardCheck.checked = data.keyboardInput !== false;

        }


        const hideText = ['DImage', 'DPanel', 'DScrollPanel', 'DModelPanel', 'DProgress', 'DPropertySheet'].includes(data.type);
        const hideColor = isFrame || ['DImage', 'DModelPanel', 'DProgress', 'DPropertySheet'].includes(data.type);

        const textTypes = ['DLabel', 'DButton', 'DNumSlider', 'DCheckBoxLabel', 'DTextEntry', 'DComboBox'];
        const hasFont = !isFrame && textTypes.includes(data.type);
        groups.text.classList.toggle('hidden', hideText);
        groups.image.classList.toggle('hidden', data.type !== 'DImage');
        groups.slider.classList.toggle('hidden', data.type !== 'DNumSlider');
        groups.color.classList.toggle('hidden', hideColor);

        document.getElementById('group-combo').classList.toggle('hidden', data.type !== 'DComboBox');
        if (data.type === 'DComboBox') {
            document.getElementById('prop-combo-choices').value = data.choices || '';
        }

        document.getElementById('group-model').classList.toggle('hidden', data.type !== 'DModelPanel');
        if (data.type === 'DModelPanel') {
            document.getElementById('prop-model-path').value = data.model || 'models/player/kleiner.mdl';
            document.getElementById('prop-model-fov').value = data.fov || 45;
            document.getElementById('model-fov-val').textContent = data.fov || 45;
        }

        const isProg = !isFrame && data.type === 'DProgress';
        document.getElementById('group-progress').classList.toggle('hidden', !isProg);
        if (isProg) {
            document.getElementById('prop-progress-val').value = data.progressVal ?? 65;
            document.getElementById('progress-val-display').textContent = data.progressVal ?? 65;
            document.getElementById('prop-progress-fill').value = data.fillCol || '#1194f0';
            document.getElementById('prop-progress-bg').value = data.bgCol || '#14161a';
            document.getElementById('prop-progress-radius').value = data.radius ?? 4;
            document.getElementById('prop-progress-border-w').value = data.borderW || 0;
            document.getElementById('prop-progress-border-col').value = data.borderCol || '#3d4450';
        }


        document.getElementById('group-font').classList.toggle('hidden', !hasFont);
        if (hasFont) {
            document.getElementById('prop-text-align').value = data.align || (data.type === 'DButton' ? 'center' : 'left');
            document.getElementById('prop-font-family').value = data.fontFamily || 'DermaDefault';
            document.getElementById('prop-font-size').value = data.fontSize || 14;
            document.getElementById('prop-font-outline').checked = Boolean(data.outline);
        }

        document.getElementById('group-animation').classList.toggle('hidden', !isFrame);
        document.getElementById('group-frame-style').classList.toggle('hidden', !isFrame);

        const isBtn = !isFrame && data.type === 'DButton';
        document.getElementById('group-button-style').classList.toggle('hidden', !isBtn);
        if (isBtn) {
            const useCustom = Boolean(data.customBtn);
            document.getElementById('prop-btn-custom').checked = useCustom;
            document.getElementById('btn-style-fields').classList.toggle('hidden', !useCustom);
            document.getElementById('prop-btn-bg').value = data.btnBg || '#1194f0';
            document.getElementById('prop-btn-hover').value = data.btnHover || '#2da5f8';
            document.getElementById('prop-btn-radius').value = data.btnRadius ?? 4;
            document.getElementById('btn-radius-val').textContent = data.btnRadius ?? 4;
            document.getElementById('prop-btn-border-w').value = data.borderW || 0;
            document.getElementById('prop-btn-border-col').value = data.borderCol || '#ffffff';
        }

        const isPanel = !isFrame && (data.type === 'DPanel' || data.type === 'DScrollPanel');
        document.getElementById('group-panel-border').classList.toggle('hidden', !isPanel);
        if (isPanel) {
            document.getElementById('prop-panel-border-w').value = data.borderW || 0;
            document.getElementById('prop-panel-border-col').value = data.borderCol || '#3d4450';
        }

        const isDocked = !isFrame && data.dock !== 'NODOCK';
        document.getElementById('group-dock').classList.toggle('hidden', isFrame);
        document.getElementById('group-dock-margin').classList.toggle('hidden', !isDocked);
        document.getElementById('group-center-btns').classList.toggle('hidden', isFrame || isDocked);
        if (!isFrame) {
            document.getElementById('prop-dock').value = data.dock || 'NODOCK';
            document.getElementById('prop-dock-margin').value = data.dockMargin ?? 5;
            inputs.x.disabled = isDocked;
            inputs.y.disabled = isDocked;
            inputs.w.disabled = (data.dock === 'TOP' || data.dock === 'BOTTOM' || data.dock === 'FILL');
            inputs.h.disabled = (data.dock === 'LEFT' || data.dock === 'RIGHT' || data.dock === 'FILL');
        } else {
            inputs.w.disabled = false;
            inputs.h.disabled = false;
        }

        renderHierarchy();
    }

    // Изменение свойств через правую панель
    Object.keys(inputs).forEach(key => {
        inputs[key].addEventListener('input', () => {
            const data = getSelected();
            if (!data) return;
            let val = inputs[key].type === 'number' ? Number(inputs[key].value) : inputs[key].value;
            if (key === 'varname') {
                val = val.replace(/[^a-zA-Z0-9_]/g, '');
                inputs[key].value = val;
                if (!val) return;
                renderHierarchy();
            }
            data[key] = val;


            if (data.id === 'frame') {
                frameEl.style.width = data.w + 'px';
                frameEl.style.height = data.h + 'px';
                document.getElementById('frame-title-display').textContent = data.text;
                updateFrameStyle();
            }
            else {
                const div = frameBody.querySelector(`[data-id="${data.id}"]`);
                if (div) updateElementDOM(div, data);
            }
        });
    });

    // Перетаскивание и изменение размера мышью
    let action = null;
    document.addEventListener('mousedown', (e) => {
        if (document.body.classList.contains('preview-mode')) return;
        const handle = e.target.closest('.resize-handle');
        const el = e.target.closest('.derma-el');
        
        if (handle) {
            const id = handle.dataset.target;
            selectItem(id);
            const data = getSelected();
            action = { mode: 'resize', id, startX: e.clientX, startY: e.clientY, origW: data.w, origH: data.h };
        } else if (el) {
            const id = el.dataset.id;
            selectItem(id);
            const data = getSelected();
            if (data.dock === 'NODOCK') {
                action = { mode: 'drag', id, startX: e.clientX, startY: e.clientY, origX: data.x, origY: data.y };
            }
        } else if (e.target.closest('#derma-frame')) {
            selectItem('frame');
            const rect = frameEl.getBoundingClientRect();
            const cRect = canvasArea.getBoundingClientRect();
            if (state.frame.anchor !== 'custom') {
                state.frame.x = Math.round(rect.left - cRect.left);
                state.frame.y = Math.round(rect.top - cRect.top);
            }
            action = { mode: 'drag-frame', id: 'frame', startX: e.clientX, startY: e.clientY, origX: state.frame.x, origY: state.frame.y };
        }
    });


    document.addEventListener('mousemove', (e) => {
        if (!action) return;
        const data = getSelected();
        const dx = e.clientX - action.startX;
        const dy = e.clientY - action.startY;

        if (action.mode === 'drag') {
            data.x = Math.max(0, snap(action.origX + dx));
            data.y = Math.max(0, snap(action.origY + dy));
        } 
        else if (action.mode === 'resize') {
            data.w = Math.max(20, snap(action.origW + dx));
            data.h = Math.max(20, snap(action.origH + dy));
        } 
        else if (action.mode === 'drag-frame') {
            if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
                state.frame.anchor = 'custom';
                if (frameAnchorSelect) frameAnchorSelect.value = 'custom';
                data.x = Math.max(0, snap(action.origX + dx));
                data.y = Math.max(0, snap(action.origY + dy));
                updateFrameStyle();
            }
        }


        if (data.id === 'frame') {
            frameEl.style.width = data.w + 'px';
            frameEl.style.height = data.h + 'px';
        } else {
            updateElementDOM(frameBody.querySelector(`[data-id="${data.id}"]`), data);
        }
        selectItem(data.id);
    });

    document.addEventListener('mouseup', () => action = null);

    // Удаление элемента и очистка
    btnDelete.addEventListener('click', () => deleteElementById(state.selectedId));


    document.getElementById('btn-clear').addEventListener('click', () => {
        frameBody.innerHTML = '';
        state.elements = [];
        state.counter = 1;
        selectItem('frame');
    });

    // Генерация GLua кода
        // ===== Логика настроек и предпросмотра анимации =====
    const animType = document.getElementById('prop-anim-type');
    const animDir = document.getElementById('prop-anim-dir');
    const animTime = document.getElementById('prop-anim-time');
    const cardRandom = document.getElementById('prop-card-random');
    const cardAngle = document.getElementById('prop-card-angle');
    const btnTestAnim = document.getElementById('btn-test-anim');

    function updateAnimUI() {
        const type = animType.value;
        state.anim.type = type;

        document.getElementById('anim-dir-group').classList.toggle('hidden', type === 'none' || type === 'fade');
        document.getElementById('anim-time-group').classList.toggle('hidden', type === 'none');
        document.getElementById('anim-card-group').classList.toggle('hidden', type !== 'card');
        btnTestAnim.classList.toggle('hidden', type === 'none');

        Array.from(animDir.options).forEach(opt => {
            if (opt.value === 'top' || opt.value === 'bottom') {
                opt.hidden = (type === 'card');
            }
        });
        if (type === 'card' && (animDir.value === 'top' || animDir.value === 'bottom')) {
            animDir.value = 'left';
        }
        state.anim.dir = animDir.value;
    }

    animType.addEventListener('change', () => { updateAnimUI(); playPreviewAnim(); });
    animDir.addEventListener('change', () => { state.anim.dir = animDir.value; playPreviewAnim(); });
    
    animTime.addEventListener('input', () => {
        state.anim.time = Number(animTime.value);
        document.getElementById('anim-time-val').textContent = state.anim.time.toFixed(1);
    });

    cardRandom.addEventListener('change', () => {
        state.anim.cardRandom = cardRandom.checked;
        document.getElementById('card-angle-slider-wrap').classList.toggle('hidden', cardRandom.checked);
    });

    cardAngle.addEventListener('input', () => {
        state.anim.cardAngle = Number(cardAngle.value);
        document.getElementById('card-angle-val').textContent = state.anim.cardAngle;
    });

    function playPreviewAnim() {
        frameEl.classList.remove('play-fade', 'play-slide-bottom', 'play-slide-top', 'play-slide-left', 'play-slide-right', 'play-card-left', 'play-card-right');
        frameEl.style.transform = '';
        if (state.anim.type === 'none') return;

        void frameEl.offsetWidth;
        frameEl.style.setProperty('--anim-duration', state.anim.time + 's');

        if (state.anim.type === 'fade') {
            frameEl.classList.add('play-fade');
        } else if (state.anim.type === 'slide') {
            frameEl.classList.add(`play-slide-${state.anim.dir}`);
        } else if (state.anim.type === 'card') {
            const sign = Math.random() < 0.5 ? -1 : 1;
            const angle = state.anim.cardRandom ? (Math.floor(Math.random() * 11) + 5) * sign : state.anim.cardAngle;
            frameEl.style.setProperty('--card-final-angle', angle + 'deg');
            frameEl.classList.add(`play-card-${state.anim.dir}`);
        }
    }

    btnTestAnim.addEventListener('click', playPreviewAnim);

    // ===== Обработка настроек шрифта, контура и выравнивания =====
    const alignSelect = document.getElementById('prop-text-align');
    const fontFamilySelect = document.getElementById('prop-font-family');
    const fontSizeInput = document.getElementById('prop-font-size');
    const fontOutlineCheck = document.getElementById('prop-font-outline');

    const fontCustomInput = document.getElementById('prop-font-custom');

    function updateTextTypography() {
        const data = getSelected();
        const textTypes = ['DLabel', 'DButton', 'DNumSlider', 'DCheckBoxLabel', 'DTextEntry', 'DComboBox'];
        if (!data || !textTypes.includes(data.type)) return;

        const isCustomFont = fontFamilySelect.value === 'custom';
        fontCustomInput.classList.toggle('hidden', !isCustomFont);

        data.align = alignSelect.value;
        data.fontFamily = isCustomFont ? (fontCustomInput.value.trim() || 'DermaDefault') : fontFamilySelect.value;
        data.fontSize = Math.max(8, Number(fontSizeInput.value) || 14);
        data.outline = fontOutlineCheck.checked;
        updateElementDOM(frameBody.querySelector(`[data-id="${data.id}"]`), data);
    }

    [alignSelect, fontFamilySelect, fontCustomInput, fontSizeInput, fontOutlineCheck].forEach(el => {
        el.addEventListener('input', updateTextTypography);
        el.addEventListener('change', updateTextTypography);
    });

    // ===== Обработка настроек DComboBox и DModelPanel =====
    const comboChoicesInput = document.getElementById('prop-combo-choices');
    const modelPathInput = document.getElementById('prop-model-path');
    const modelFovInput = document.getElementById('prop-model-fov');

    comboChoicesInput.addEventListener('input', () => {
        const data = getSelected();
        if (data && data.type === 'DComboBox') data.choices = comboChoicesInput.value;
    });

    modelPathInput.addEventListener('input', () => {
        const data = getSelected();
        if (!data || data.type !== 'DModelPanel') return;
        data.model = modelPathInput.value;
        updateElementDOM(frameBody.querySelector(`[data-id="${data.id}"]`), data);
    });

    modelFovInput.addEventListener('input', () => {
        const data = getSelected();
        if (!data || data.type !== 'DModelPanel') return;
        data.fov = Number(modelFovInput.value);
        document.getElementById('model-fov-val').textContent = data.fov;
    });

    // ===== Обработка кастомного дизайна кнопки (DButton.Paint) =====
    const btnCustomCheck = document.getElementById('prop-btn-custom');
    const btnBgInput = document.getElementById('prop-btn-bg');
    const btnHoverInput = document.getElementById('prop-btn-hover');
    const btnRadiusInput = document.getElementById('prop-btn-radius');
    const btnBorderWInput = document.getElementById('prop-btn-border-w');
    const btnBorderColInput = document.getElementById('prop-btn-border-col');

    const panelBorderWInput = document.getElementById('prop-panel-border-w');
    const panelBorderColInput = document.getElementById('prop-panel-border-col');

    function updatePanelBorder() {
        const data = getSelected();
        if (!data || (data.type !== 'DPanel' && data.type !== 'DScrollPanel')) return;
        data.borderW = Math.max(0, Number(panelBorderWInput.value) || 0);
        data.borderCol = panelBorderColInput.value;
        updateElementDOM(frameBody.querySelector(`[data-id="${data.id}"]`), data);
    }

    [panelBorderWInput, panelBorderColInput].forEach(el => {
        el.addEventListener('input', updatePanelBorder);
        el.addEventListener('change', updatePanelBorder);
    });


    function updateButtonStyle() {
        const data = getSelected();
        if (!data || data.type !== 'DButton') return;
        data.customBtn = btnCustomCheck.checked;
        data.btnBg = btnBgInput.value;
        data.btnHover = btnHoverInput.value;
        data.btnRadius = Number(btnRadiusInput.value);
        data.borderW = Math.max(0, Number(btnBorderWInput.value) || 0);
        data.borderCol = btnBorderColInput.value;

        document.getElementById('btn-style-fields').classList.toggle('hidden', !data.customBtn);
        document.getElementById('btn-radius-val').textContent = data.btnRadius;
        updateElementDOM(frameBody.querySelector(`[data-id="${data.id}"]`), data);
    }

    [btnCustomCheck, btnBgInput, btnHoverInput, btnRadiusInput, btnBorderWInput, btnBorderColInput].forEach(el => {
        el.addEventListener('input', updateButtonStyle);
        el.addEventListener('change', updateButtonStyle);
    });

    // ===== Обработка настроек вкладок (DPropertySheet) =====
    const tabsListInput = document.getElementById('prop-tabs-list');
    const activeTabSelect = document.getElementById('prop-active-tab');

    tabsListInput.addEventListener('input', () => {
        const data = getSelected();
        if (!data || data.type !== 'DPropertySheet') return;
        data.tabs = tabsListInput.value;
        const tabNames = data.tabs.split(',').map(s => s.trim()).filter(Boolean);
        data.activeTab = Math.min(data.activeTab || 0, Math.max(0, tabNames.length - 1));
        activeTabSelect.innerHTML = tabNames.map((n, i) => `<option value="${i}">${i + 1}. ${n}</option>`).join('');
        activeTabSelect.value = data.activeTab;
        recalculateLayout(data.id);
    });

    activeTabSelect.addEventListener('change', () => {
        const data = getSelected();
        if (!data || data.type !== 'DPropertySheet') return;
        data.activeTab = Number(activeTabSelect.value);
        recalculateLayout(data.id);
    });


    // ===== Генерация GLua кода с поддержкой анимаций =====
    function hexToRgb(hex) {
        const num = parseInt(hex.slice(1), 16);
        return `${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}`;
    }

    function buildAnimationGLua(v, w, h, a) {
        const anchor = state.frame.anchor || 'center';
        const posMap = {
            'center': [`(ScrW() - ${w}) / 2`, `(ScrH() - ${h}) / 2`],
            'top-center': [`(ScrW() - ${w}) / 2`, `0`],
            'bottom-center': [`(ScrW() - ${w}) / 2`, `ScrH() - ${h}`],
            'top-left': [`0`, `0`],
            'top-right': [`ScrW() - ${w}`, `0`],
            'bottom-left': [`0`, `ScrH() - ${h}`],
            'bottom-right': [`ScrW() - ${w}`, `ScrH() - ${h}`],
            'custom': [`ScrW() * ${(state.frame.x / 1920).toFixed(4)}`, `ScrH() * ${(state.frame.y / 1080).toFixed(4)}`]
        };

        const [txExpr, tyExpr] = posMap[anchor] || posMap['center'];

        if (a.type === 'none') {
            return anchor === 'center' ? `${v}:Center()\n` : `${v}:SetPos(${txExpr}, ${tyExpr})\n`;
        }
        let s = `local tx, ty = ${txExpr}, ${tyExpr}\n`;


        if (a.type === 'fade') {
            s += `${v}:SetPos(tx, ty)\n${v}:SetAlpha(0)\n${v}:AlphaTo(255, ${a.time}, 0)\n`;
        } else if (a.type === 'slide') {
            const start = {
                bottom: `tx, ScrH()`, top: `tx, -${h}`,
                left: `-${w}, ty`, right: `ScrW(), ty`
            }[a.dir];
            s += `${v}:SetPos(${start})\n${v}:MoveTo(tx, ty, ${a.time}, 0, 0.3)\n`;
        } else if (a.type === 'card') {
            const startX = a.dir === 'left' ? `-${w}` : `ScrW()`;
            const angleCode = a.cardRandom ? `math.Rand(5, 15) * (math.random(0, 1) == 1 and 1 or -1)` : `${a.cardAngle}`;
            s += `local targetAng = ${angleCode}\n`;
            s += `${v}.CurAng = ${a.dir === 'left' ? -35 : 35}\n`;
            s += `${v}:SetPos(${startX}, ScrH())\n`;
            s += `${v}:MoveTo(tx, ty, ${a.time}, 0, 0.25)\n`;
            s += `${v}.Think = function(self)\n`;
            s += `\tself.CurAng = Lerp(FrameTime() * (6 / ${a.time}), self.CurAng, targetAng)\n`;
            s += `\tlocal mDown = input.IsMouseDown(MOUSE_LEFT)\n`;
            s += `\tif mDown and not self.WasMouseDown then\n`;
            s += `\t\tlocal mx, my = gui.MousePos()\n`;
            s += `\t\tlocal cx, cy = self:LocalToScreen(self:GetWide() / 2, self:GetTall() / 2)\n`;
            s += `\t\tlocal rad = math.rad(-self.CurAng)\n`;
            s += `\t\tlocal dx, dy = mx - cx, my - cy\n`;
            s += `\t\tlocal rx = cx + dx * math.cos(rad) - dy * math.sin(rad)\n`;
            s += `\t\tlocal ry = cy + dx * math.sin(rad) + dy * math.cos(rad)\n`;
            s += `\t\tlocal function checkClick(pnl)\n`;
            s += `\t\t\tfor _, child in ipairs(pnl:GetChildren()) do\n`;
            s += `\t\t\t\tif child:IsVisible() then\n`;
            s += `\t\t\t\t\tcheckClick(child)\n`;
            s += `\t\t\t\t\tlocal x1, y1 = child:LocalToScreen(0, 0)\n`;
            s += `\t\t\t\t\tlocal x2, y2 = x1 + child:GetWide(), y1 + child:GetTall()\n`;
            s += `\t\t\t\t\tif rx >= x1 and rx <= x2 and ry >= y1 and ry <= y2 and child.DoClick then\n`;
            s += `\t\t\t\t\t\tchild:DoClick()\n`;
            s += `\t\t\t\t\tend\n`;
            s += `\t\t\t\tend\n`;
            s += `\t\t\tend\n`;
            s += `\t\tend\n`;
            s += `\t\tcheckClick(self)\n`;
            s += `\tend\n`;
            s += `\tself.WasMouseDown = mDown\n`;
            s += `end\n`;
            s += `local oldPaint = ${v}.Paint\n${v}.Paint = function(self, pw, ph)\n`;
            s += `\tlocal m = Matrix()\n\tlocal cx, cy = self:LocalToScreen(pw / 2, ph / 2)\n`;
            s += `\tm:Translate(Vector(cx, cy, 0))\n\tm:Rotate(Angle(0, self.CurAng, 0))\n\tm:Translate(Vector(-cx, -cy, 0))\n`;
            s += `\tcam.PushModelMatrix(m)\n\tif oldPaint then oldPaint(self, pw, ph) end\nend\n`;
            s += `${v}.PaintOver = function(self, pw, ph)\n\tcam.PopModelMatrix()\nend\n`;
        }

        return s;
    }
    // ===== Настройка внешнего вида DFrame =====
    const frameBgInput = document.getElementById('prop-frame-bg');
    const frameHeaderInput = document.getElementById('prop-frame-header');
    const frameAlphaInput = document.getElementById('prop-frame-alpha');
    const frameRadiusInput = document.getElementById('prop-frame-radius');
    const frameHeaderEl = document.getElementById('frame-header');
    const frameBlurCheck = document.getElementById('prop-frame-blur');
    const frameBlurAmtInput = document.getElementById('prop-frame-blur-amt');
    const frameBorderWInput = document.getElementById('prop-frame-border-w');
    const frameBorderColInput = document.getElementById('prop-frame-border-col');
    const frameAnchorSelect = document.getElementById('prop-frame-anchor');
    const frameInvisibleCheck = document.getElementById('prop-frame-invisible');
    const frameDraggableCheck = document.getElementById('prop-frame-draggable');
    const frameCloseBtnCheck = document.getElementById('prop-frame-closebtn');
    const frameMouseCheck = document.getElementById('prop-frame-mouse');
    const frameKeyboardCheck = document.getElementById('prop-frame-keyboard');






    function updateFrameStyle() {
        const f = state.frame;
        f.bg = frameBgInput.value;
        f.headerBg = frameHeaderInput.value;
        f.alpha = Number(frameAlphaInput.value);
        f.radius = Number(frameRadiusInput.value);
        f.blur = frameBlurCheck.checked;
        f.blurAmt = Number(frameBlurAmtInput.value);
        f.borderW = Math.max(0, Number(frameBorderWInput.value) || 0);
        f.borderCol = frameBorderColInput.value;

        if (frameAnchorSelect) f.anchor = frameAnchorSelect.value;
        if (frameInvisibleCheck) f.invisible = frameInvisibleCheck.checked;
        if (frameDraggableCheck) f.draggable = frameDraggableCheck.checked;
        if (frameCloseBtnCheck) f.closeBtn = frameCloseBtnCheck.checked;
        if (frameMouseCheck) f.mouseInput = frameMouseCheck.checked;
        if (frameKeyboardCheck) f.keyboardInput = frameKeyboardCheck.checked;

        document.getElementById('frame-alpha-val').textContent = f.alpha;
        document.getElementById('frame-radius-val').textContent = f.radius;
        document.getElementById('frame-blur-wrap').classList.toggle('hidden', !f.blur);
        document.getElementById('frame-blur-val').textContent = f.blurAmt;

        if (frameAnchorSelect) f.anchor = frameAnchorSelect.value;
        if (frameInvisibleCheck) f.invisible = frameInvisibleCheck.checked;
        if (frameDraggableCheck) f.draggable = frameDraggableCheck.checked;
        if (frameCloseBtnCheck) f.closeBtn = frameCloseBtnCheck.checked;
        if (frameMouseCheck) f.mouseInput = frameMouseCheck.checked;
        if (frameKeyboardCheck) f.keyboardInput = frameKeyboardCheck.checked;


        if (canvasArea) {
            const cw = canvasArea.clientWidth;
            const ch = canvasArea.clientHeight;
            const fw = Number(f.w) || 500;
            const fh = Number(f.h) || 350;

            let left = Math.round((cw - fw) / 2);
            let top = Math.round((ch - fh) / 2);

            if (f.anchor === 'top-center') {
                top = 0;
            } else if (f.anchor === 'bottom-center') {
                top = Math.max(0, ch - fh);
            } else if (f.anchor === 'top-left') {
                left = 0;
                top = 0;
            } else if (f.anchor === 'top-right') {
                left = Math.max(0, cw - fw);
                top = 0;
            } else if (f.anchor === 'bottom-left') {
                left = 0;
                top = Math.max(0, ch - fh);
            } else if (f.anchor === 'bottom-right') {
                left = Math.max(0, cw - fw);
                top = Math.max(0, ch - fh);
            } else if (f.anchor === 'custom') {
                left = Number(f.x) || 0;
                top = Number(f.y) || 0;
            }

            frameEl.style.left = left + 'px';
            frameEl.style.top = top + 'px';
        }



        frameEl.classList.toggle('frame-invisible', f.invisible);
        frameEl.classList.toggle('hide-close', !f.closeBtn);

        const opacity = (f.alpha / 255).toFixed(2);
        frameEl.style.backgroundColor = f.invisible ? 'transparent' : `rgba(${hexToRgb(f.bg)}, ${opacity})`;
        frameHeaderEl.style.backgroundColor = f.headerBg;
        frameEl.style.borderRadius = f.radius + 'px';
        frameEl.style.setProperty('--frame-blur', (!f.invisible && f.blur) ? (f.blurAmt * 1.5) + 'px' : '0px');
        frameEl.style.border = (!f.invisible && f.borderW > 0) ? `${f.borderW}px solid ${f.borderCol}` : 'none';
    }

    [frameBgInput, frameHeaderInput, frameAlphaInput, frameRadiusInput, frameBlurCheck, frameBlurAmtInput, frameBorderWInput, frameBorderColInput, frameAnchorSelect, frameInvisibleCheck, frameDraggableCheck, frameCloseBtnCheck, frameMouseCheck, frameKeyboardCheck].filter(Boolean).forEach(el => {

        el.addEventListener('input', updateFrameStyle);
        el.addEventListener('change', updateFrameStyle);
    });


    // ===== Обработка смены Dock и DockMargin =====
    const dockSelect = document.getElementById('prop-dock');
    const dockMarginInput = document.getElementById('prop-dock-margin');

    dockSelect.addEventListener('change', () => {
        const data = getSelected();
        if (!data || data.id === 'frame') return;
        data.dock = dockSelect.value;
        updateElementDOM(frameBody.querySelector(`[data-id="${data.id}"]`), data);
        selectItem(data.id);
    });

    dockMarginInput.addEventListener('input', () => {
        const data = getSelected();
        if (!data || data.id === 'frame') return;
        data.dockMargin = Number(dockMarginInput.value);
        updateElementDOM(frameBody.querySelector(`[data-id="${data.id}"]`), data);
    });

    // Вспомогательные функции перевода в адаптивные проценты (база 1920x1080)
    const fmtW = (val, isRel) => isRel ? `ScrW() * ${(val / 1920).toFixed(4)}` : `${val}`;
    const fmtH = (val, isRel) => isRel ? `ScrH() * ${(val / 1080).toFixed(4)}` : `${val}`;

    // ===== Обработка настроек прогресс-бара (DProgress) =====
    const progValInput = document.getElementById('prop-progress-val');
    const progFillInput = document.getElementById('prop-progress-fill');
    const progBgInput = document.getElementById('prop-progress-bg');
    const progRadiusInput = document.getElementById('prop-progress-radius');
    const progBorderWInput = document.getElementById('prop-progress-border-w');
    const progBorderColInput = document.getElementById('prop-progress-border-col');

    function updateProgressProps() {
        const data = getSelected();
        if (!data || data.type !== 'DProgress') return;
        data.progressVal = Number(progValInput.value);
        data.fillCol = progFillInput.value;
        data.bgCol = progBgInput.value;
        data.radius = Math.max(0, Number(progRadiusInput.value) || 0);
        data.borderW = Math.max(0, Number(progBorderWInput.value) || 0);
        data.borderCol = progBorderColInput.value;

        document.getElementById('progress-val-display').textContent = data.progressVal;
        updateElementDOM(frameBody.querySelector(`[data-id="${data.id}"]`), data);
    }

    [progValInput, progFillInput, progBgInput, progRadiusInput, progBorderWInput, progBorderColInput].forEach(el => {
        el.addEventListener('input', updateProgressProps);
        el.addEventListener('change', updateProgressProps);
    });

    const escLua = (str) => String(str || '').replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');

    // ===== Генерация GLua кода (Пиксели / Проценты + Dock) =====
    document.getElementById('btn-generate').addEventListener('click', () => {
        const f = state.frame;
        const isRel = document.getElementById('export-mode').value === 'rel';
        const fw = fmtW(f.w, isRel);
        const fh = fmtH(f.h, isRel);

        let code = `local ${f.varname} = vgui.Create("DFrame")\n`;
        let fontsCode = '';
        const fontMap = {};
        state.elements.forEach(el => {
            const textTypes = ['DLabel', 'DButton', 'DNumSlider', 'DCheckBoxLabel', 'DTextEntry', 'DComboBox'];
            if (textTypes.includes(el.type)) {
                const isCustom = (el.fontFamily && el.fontFamily !== 'DermaDefault') || (el.fontSize && el.fontSize !== 14) || el.outline;
                if (isCustom) {
                    const fName = `DermaEditor_${el.varname}_Font`;
                    fontMap[el.id] = fName;
                    const realFont = (el.fontFamily && el.fontFamily !== 'DermaDefault') ? el.fontFamily : 'Tahoma';
                    const sizeVal = el.fontSize || 14;
                    const sizeExpr = isRel ? `math.max(12, math.Round(ScrH() * ${(sizeVal / 1080).toFixed(4)}))` : `${sizeVal}`;
                    fontsCode += `surface.CreateFont("${fName}", {\n\tfont = "${realFont}",\n\tsize = ${sizeExpr},\n\tweight = 500,\n\toutline = ${el.outline ? 'true' : 'false'}\n})\n\n`;
                }
            }
        });

        code = fontsCode + code;

        const isInv = Boolean(f.invisible);
        const isDrag = f.draggable !== false;
        const hasClose = !isInv && (f.closeBtn !== false);
        const hasMouse = f.mouseInput !== false;
        const hasKey = f.keyboardInput !== false;

        code += `${f.varname}:SetSize(${fw}, ${fh})\n`;
        code += `${f.varname}:SetTitle("${isInv ? '' : escLua(f.text)}")\n`;
        code += `${f.varname}:SetDraggable(${isDrag ? 'true' : 'false'})\n`;
        code += `${f.varname}:ShowCloseButton(${hasClose ? 'true' : 'false'})\n`;

        if (hasMouse && hasKey) {
            code += `${f.varname}:MakePopup()\n`;
        } else {
            code += `${f.varname}:SetMouseInputEnabled(${hasMouse ? 'true' : 'false'})\n`;
            code += `${f.varname}:SetKeyboardInputEnabled(${hasKey ? 'true' : 'false'})\n`;
        }

        code += `${f.varname}:DockPadding(0, ${isInv ? 0 : 24}, 0, 0)\n`;
        if (!isInv) {
            code += `${f.varname}.btnMinim:SetVisible(false)\n`;
            code += `${f.varname}.btnMaxim:SetVisible(false)\n`;
        }

        // Отрисовка фона и шапки DFrame
        if (isInv) {
            code += `${f.varname}.Paint = function(self, w, h) end\n`;
        } else {
            if (f.blur) {
                code += `local blurMat = Material("pp/blurscreen")\n`;
            }
            code += `${f.varname}.Paint = function(self, w, h)\n`;
            if (f.blur) {
                code += `\tlocal x, y = self:LocalToScreen(0, 0)\n`;
                code += `\tsurface.SetDrawColor(255, 255, 255)\n`;
                code += `\tsurface.SetMaterial(blurMat)\n`;
                code += `\tfor i = 1, 3 do\n`;
                code += `\t\tblurMat:SetFloat("$blur", (i / 3) * ${f.blurAmt || 4})\n`;
                code += `\t\tblurMat:Recompute()\n`;
                code += `\t\trender.UpdateScreenEffectTexture()\n`;
                code += `\t\tsurface.DrawTexturedRect(x * -1, y * -1, ScrW(), ScrH())\n`;
                code += `\tend\n`;
            }
            if (f.borderW > 0) {
                code += `\tdraw.RoundedBox(${f.radius}, 0, 0, w, h, Color(${hexToRgb(f.borderCol || '#1194f0')}, 255))\n`;
                const b = f.borderW;
                const innerR = Math.max(0, f.radius - b);
                code += `\tdraw.RoundedBox(${innerR}, ${b}, ${b}, w - ${b * 2}, h - ${b * 2}, Color(${hexToRgb(f.bg)}, ${f.alpha}))\n`;
            } else {
                code += `\tdraw.RoundedBox(${f.radius}, 0, 0, w, h, Color(${hexToRgb(f.bg)}, ${f.alpha}))\n`;
            }
            if (f.radius > 0) {
                code += `\tdraw.RoundedBoxEx(${f.radius}, 0, 0, w, 24, Color(${hexToRgb(f.headerBg)}, 255), true, true, false, false)\n`;
            } else {
                code += `\tdraw.RoundedBox(0, 0, 0, w, 24, Color(${hexToRgb(f.headerBg)}, 255))\n`;
            }
            code += `end\n`;
        }


        // Анимация появления (передаём уже отформатированные размеры fw, fh)
        code += buildAnimationGLua(f.varname, fw, fh, state.anim) + `\n`;

        function generateChildrenGLua(parentId, parentVar, onlyTabIndex = null) {
            state.elements.filter(el => el.parentId === parentId && (onlyTabIndex === null || (el.tabIndex || 0) === onlyTabIndex)).forEach(el => {
                const v = el.varname;
                const isRootChild = (parentId === 'frame' && !f.invisible);
                code += `local ${v} = vgui.Create("${el.type}", ${parentVar})\n`;

                if (el.dock && el.dock !== 'NODOCK') {
                    code += `${v}:Dock(${el.dock})\n`;
                    if (el.dockMargin > 0) {
                        code += `${v}:DockMargin(${el.dockMargin}, ${el.dockMargin}, ${el.dockMargin}, ${el.dockMargin})\n`;
                    }
                    if (el.dock === 'TOP' || el.dock === 'BOTTOM') code += `${v}:SetTall(${fmtH(el.h, isRel)})\n`;
                    if (el.dock === 'LEFT' || el.dock === 'RIGHT') code += `${v}:SetWide(${fmtW(el.w, isRel)})\n`;
                } else {
                    const ex = isRel ? `ScrW() * ${(el.x / 1920).toFixed(4)}` : `${el.x}`;
                    const eyOffset = isRootChild ? ' + 24' : '';
                    const eyBase = isRel ? `ScrH() * ${(el.y / 1080).toFixed(4)}` : `${el.y}`;
                    const ey = isRel ? `${eyBase}${eyOffset}` : `${el.y + (isRootChild ? 24 : 0)}`;
                    code += `${v}:SetPos(${ex}, ${ey})\n`;
                    code += `${v}:SetSize(${fmtW(el.w, isRel)}, ${fmtH(el.h, isRel)})\n`;
                }

                if (el.type === 'DButton' || el.type === 'DLabel' || el.type === 'DCheckBoxLabel') {
                    code += `${v}:SetText("${el.text}")\n`;
                }

                if (el.type === 'DButton' && el.customBtn) {
                    const r = el.btnRadius ?? 4;
                    const bgRgb = hexToRgb(el.btnBg || '#1194f0');
                    const hovRgb = hexToRgb(el.btnHover || '#2da5f8');
                    const bw = el.borderW || 0;
                    code += `${v}.Paint = function(self, w, h)\n`;
                    code += `\tlocal col = self:IsHovered() and Color(${hovRgb}) or Color(${bgRgb})\n`;
                    if (bw > 0) {
                        const bCol = hexToRgb(el.borderCol || '#ffffff');
                        const inR = Math.max(0, r - bw);
                        code += `\tdraw.RoundedBox(${r}, 0, 0, w, h, Color(${bCol}))\n`;
                        code += `\tdraw.RoundedBox(${inR}, ${bw}, ${bw}, w - ${bw * 2}, h - ${bw * 2}, col)\n`;
                    } else {
                        code += `\tdraw.RoundedBox(${r}, 0, 0, w, h, col)\n`;
                    }
                    code += `end\n`;
                }

                if (el.type === 'DPanel' || el.type === 'DScrollPanel') {
                    const bw = el.borderW || 0;
                    code += `${v}.Paint = function(self, w, h)\n`;
                    if (bw > 0) {
                        const bCol = hexToRgb(el.borderCol || '#3d4450');
                        code += `\tdraw.RoundedBox(4, 0, 0, w, h, Color(${bCol}))\n`;
                        code += `\tdraw.RoundedBox(${Math.max(0, 4 - bw)}, ${bw}, ${bw}, w - ${bw * 2}, h - ${bw * 2}, Color(${hexToRgb(el.color)}))\n`;
                    } else {
                        code += `\tdraw.RoundedBox(4, 0, 0, w, h, Color(${hexToRgb(el.color)}))\n`;
                    }
                    code += `end\n`;
                }


                if (el.type === 'DLabel' || el.type === 'DButton' || el.type === 'DComboBox') {
                    const alignNum = { left: 4, center: 5, right: 6 }[el.align || (el.type === 'DButton' ? 'center' : 'left')];
                    code += `${v}:SetContentAlignment(${alignNum})\n`;
                    if (fontMap[el.id]) code += `${v}:SetFont("${fontMap[el.id]}")\n`;
                }
                if (el.type === 'DTextEntry') {
                    if (fontMap[el.id]) code += `${v}:SetFont("${fontMap[el.id]}")\n`;
                    if (el.color !== '#222222') code += `${v}:SetTextColor(Color(${hexToRgb(el.color)}))\n`;
                }
                if (el.type === 'DCheckBoxLabel') {
                    if (fontMap[el.id]) code += `${v}.Label:SetFont("${fontMap[el.id]}")\n`;
                    code += `${v}:SizeToContents()\n`;
                }

                if (el.type === 'DNumSlider' && fontMap[el.id]) {
                    code += `${v}.Label:SetFont("${fontMap[el.id]}")\n`;
                }
                if (el.type === 'DLabel' || el.type === 'DCheckBoxLabel' || ((el.type === 'DButton' || el.type === 'DComboBox') && el.color !== '#222222')) {
                    code += `${v}:SetTextColor(Color(${hexToRgb(el.color)}))\n`;
                }
                if (el.type === 'DComboBox') {
                    code += `${v}:SetValue("${el.text || 'Выберите...'}")\n`;
                    (el.choices || '').split(',').map(s => s.trim()).filter(Boolean).forEach(choice => {
                        code += `${v}:AddChoice("${choice}")\n`;
                    });
                }
                if (el.type === 'DModelPanel') {
                    code += `${v}:SetModel("${el.model || 'models/player/kleiner.mdl'}")\n`;
                    code += `${v}:SetFOV(${el.fov || 45})\n`;
                }

                if (el.type === 'DProgress') {
                    const frac = ((el.progressVal ?? 65) / 100).toFixed(2);
                    const r = el.radius ?? 4;
                    const bgRgb = hexToRgb(el.bgCol || '#14161a');
                    const fillRgb = hexToRgb(el.fillCol || '#1194f0');
                    const bw = el.borderW || 0;

                    code += `${v}:SetFraction(${frac})\n`;
                    code += `${v}.Paint = function(self, w, h)\n`;
                    if (bw > 0) {
                        const bCol = hexToRgb(el.borderCol || '#3d4450');
                        const inR = Math.max(0, r - bw);
                        const inH = `h - ${bw * 2}`;
                        code += `\tdraw.RoundedBox(${r}, 0, 0, w, h, Color(${bCol}))\n`;
                        code += `\tdraw.RoundedBox(${inR}, ${bw}, ${bw}, w - ${bw * 2}, ${inH}, Color(${bgRgb}))\n`;
                        code += `\tlocal fillW = math.Clamp((w - ${bw * 2}) * self:GetFraction(), 0, w - ${bw * 2})\n`;
                        code += `\tif fillW > 0 then\n`;
                        code += `\t\tlocal fr = math.min(${inR}, math.floor(fillW / 2), math.floor((${inH}) / 2))\n`;
                        code += `\t\tdraw.RoundedBox(fr, ${bw}, ${bw}, fillW, ${inH}, Color(${fillRgb}))\n`;
                        code += `\tend\n`;
                    } else {
                        code += `\tdraw.RoundedBox(${r}, 0, 0, w, h, Color(${bgRgb}))\n`;
                        code += `\tlocal fillW = math.Clamp(w * self:GetFraction(), 0, w)\n`;
                        code += `\tif fillW > 0 then\n`;
                        code += `\t\tlocal fr = math.min(${r}, math.floor(fillW / 2), math.floor(h / 2))\n`;
                        code += `\t\tdraw.RoundedBox(fr, 0, 0, fillW, h, Color(${fillRgb}))\n`;
                        code += `\tend\n`;
                    }
                    code += `end\n`;
                }




                if (el.type === 'DImage') code += `${v}:SetImage("${el.image}")\n`;
                if (el.type === 'DNumSlider') code += `${v}:SetText("${el.text}")\n${v}:SetMin(${el.min})\n${v}:SetMax(${el.max})\n${v}:SetDecimals(0)\n`;

                code += `\n`;

                if (el.type === 'DPropertySheet') {
                    const tabNames = (el.tabs || 'Главная, Настройки').split(',').map(s => s.trim()).filter(Boolean);
                    tabNames.forEach((tabTitle, tIdx) => {
                        const tabVar = `${v}_Tab${tIdx + 1}`;
                        code += `local ${tabVar} = vgui.Create("DPanel", ${v})\n`;
                        code += `${tabVar}:Dock(FILL)\n`;
                        code += `${tabVar}.Paint = function(self, w, h) draw.RoundedBox(4, 0, 0, w, h, Color(28, 32, 38, 220)) end\n`;
                        code += `${v}:AddSheet("${tabTitle}", ${tabVar}, "icon16/page.png")\n\n`;
                        generateChildrenGLua(el.id, tabVar, tIdx);
                    });
                } else {
                    generateChildrenGLua(el.id, v);
                }
            });
        }

        generateChildrenGLua('frame', f.varname);


        gluaOutput.value = code.trim();
        modal.classList.remove('hidden');
    });

    // Управление модальным окном
    document.getElementById('btn-close-modal').addEventListener('click', () => modal.classList.add('hidden'));
    document.getElementById('btn-copy-code').addEventListener('click', () => {
        gluaOutput.select();
        navigator.clipboard.writeText(gluaOutput.value);
    });

    // ===== Система локализации RU / EN =====
    const DICT_EN = {
        "Привязка к сетке (10px)": "Snap to grid (10px)",
        "Пиксели (px)": "Pixels (px)",
        "Проценты (ScrW / ScrH)": "Percent (ScrW / ScrH)",
        "Очистить холст": "Clear Canvas",
        "Сгенерировать GLua": "Generate GLua",
        "Элементы Derma": "Derma Elements",
        "Нажмите, чтобы добавить на окно": "Click to add to the window",
        "Кнопка (DButton)": "Button (DButton)",
        "Текст (DLabel)": "Label (DLabel)",
        "Изображение (DImage)": "Image (DImage)",
        "Ползунок (DNumSlider)": "Slider (DNumSlider)",
        "Галочка (DCheckBoxLabel)": "Checkbox (DCheckBoxLabel)",
        "Поле ввода (DTextEntry)": "Text Entry (DTextEntry)",
        "Панель (DPanel)": "Panel (DPanel)",
        "Скролл-панель (DScrollPanel)": "Scroll Panel (DScrollPanel)",
        "Список (DComboBox)": "Combo Box (DComboBox)",
        "3D Модель (DModelPanel)": "3D Model (DModelPanel)",
        "Слои (Hierarchy)": "Layers (Hierarchy)",
        "Перетащите на DPanel": "Drag onto DPanel",
        "Свойства элемента": "Element Properties",
        "Тип элемента:": "Element Type:",
        "Имя переменной (GLua):": "Variable Name (GLua):",
        "Позиция X:": "Position X:",
        "Позиция Y:": "Position Y:",
        "Ширина (W):": "Width (W):",
        "Высота (H):": "Height (H):",
        "Заголовок / Текст:": "Title / Text:",
        "Путь к материалу (VMT/PNG):": "Material Path (VMT/PNG):",
        "Пункты списка (через запятую):": "Choices (comma-separated):",
        "Путь к модели (.mdl):": "Model Path (.mdl):",
        "Мин:": "Min:",
        "Макс:": "Max:",
        "Цвет текста / фона:": "Text / Background Color:",
        "Удалить элемент": "Delete Element",
        "Анимация появления": "Open Animation",
        "Тип анимации:": "Animation Type:",
        "Нет анимации": "None",
        "Слайд": "Slide",
        "Раздача карты": "Card Deal",
        "Затемнение (Fade)": "Fade In",
        "Направление:": "Direction:",
        "Снизу": "From Bottom",
        "Сверху": "From Top",
        "Слева": "From Left",
        "Справа": "From Right",
        "▶ Проиграть анимацию": "▶ Play Animation",
        "Стиль окна (DFrame)": "Window Style (DFrame)",
        "Фон окна:": "Window Background:",
        "Фон шапки:": "Header Background:",
        "Привязка (Dock):": "Docking (Dock):",
        "Нет (по координатам)": "None (Coordinates)",
        "TOP (Прижать к верху)": "TOP (Dock Top)",
        "BOTTOM (Прижать к низу)": "BOTTOM (Dock Bottom)",
        "LEFT (Прижать влево)": "LEFT (Dock Left)",
        "RIGHT (Прижать вправо)": "RIGHT (Dock Right)",
        "FILL (Заполнить всё место)": "FILL (Dock Fill)",
        "Отступ DockMargin (px):": "DockMargin (px):",
        "Выравнивание текста:": "Text Alignment:",
        "Слева (4)": "Left (4)",
        "По центру (5)": "Center (5)",
        "Справа (6)": "Right (6)",
        "Шрифт:": "Font:",
        "Свой шрифт...": "Custom font...",
        "Размер (px):": "Font Size (px):",
        "Контур текста (Outline)": "Text Outline",
        "Готовый клиентский GLua код": "Generated Client GLua Code",
        "Скопировать код": "Copy Code",
        "💾 Сохранить макет": "💾 Save Layout",
        "📂 Загрузить макет": "📂 Load Layout",
        "Дублировать (Ctrl+D)": "Duplicate (Ctrl+D)",
        "👁 Вернуться в редактор": "👁 Back to Editor",
        "Фон кнопки:": "Button Background:",
        "При наведении:": "On Hover:",
        "Обводка окна (px):": "Window Border (px):",
        "Цвет обводки:": "Border Color:",
        "Обводка панели (px):": "Panel Border (px):",
        "Обводка кнопки (px):": "Button Border (px):",
        "Центр по X": "Center X",
        "Центр по Y": "Center Y",
        "Прогресс-бар (DProgress)": "Progress Bar (DProgress)",
        "Цвет полоски:": "Fill Color:",
        "Фон полоски:": "Bar Background:",
        "Скругление (px):": "Radius (px):",
        "Обводка (px):": "Border (px):",
        "Вкладки (DPropertySheet)": "Tabs (DPropertySheet)",
        "Названия вкладок (через запятую):": "Tab Names (comma-separated):",
        "Активная вкладка в редакторе:": "Active Tab in Editor:",
        "Позиция на экране:": "Screen Position:",
        "По центру экрана": "Center of Screen",
        "Верхний левый угол": "Top Left Corner",
        "Верхний правый угол": "Top Right Corner",
        "Нижний левый угол": "Bottom Left Corner",
        "Нижний правый угол": "Bottom Right Corner",
        "Сверху по центру": "Top Center",
        "Снизу по центру": "Bottom Center",
        "Свободная позиция (X, Y)": "Custom Position (X, Y)"
    };

    const langSelect = document.getElementById('lang-select');
    const textNodeMap = new Map();

    // Собираем все текстовые узлы интерфейса для мгновенного переключения
    function collectTextNodes(root) {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
        let node;
        while ((node = walker.nextNode())) {
            if (node.parentElement && ['SCRIPT', 'STYLE', 'TEXTAREA'].includes(node.parentElement.tagName)) continue;
            if (node.parentElement && node.parentElement.closest('#derma-frame, #hierarchy-tree')) continue;
            const raw = node.nodeValue.trim();
            if (raw && DICT_EN[raw]) {
                textNodeMap.set(node, { ru: raw, en: DICT_EN[raw], prefix: node.nodeValue.match(/^\s*/)[0], suffix: node.nodeValue.match(/\s*$/)[0] });
            }
        }
    }

    function applyLanguage(lang) {
        textNodeMap.forEach((data, node) => {
            node.nodeValue = data.prefix + (lang === 'en' ? data.en : data.ru) + data.suffix;
        });

        // Перевод сложных подписей с динамическими числами внутри
        const isEn = lang === 'en';
        document.getElementById('prop-anim-time').previousElementSibling.innerHTML =
            isEn ? `Duration: <span id="anim-time-val">${state.anim.time.toFixed(1)}</span> sec.` : `Время анимации: <span id="anim-time-val">${state.anim.time.toFixed(1)}</span> сек.`;
        document.getElementById('prop-card-random').nextSibling.nodeValue =
            isEn ? ' Random angle (5° – 15°)' : ' Рандомный угол (5° – 15°)';
        document.getElementById('prop-card-angle').previousElementSibling.innerHTML =
            isEn ? `Tilt angle: <span id="card-angle-val">${state.anim.cardAngle}</span>°` : `Угол наклона: <span id="card-angle-val">${state.anim.cardAngle}</span>°`;
        document.getElementById('prop-frame-alpha').previousElementSibling.innerHTML =
            isEn ? `Background alpha: <span id="frame-alpha-val">${state.frame.alpha}</span>` : `Прозрачность фона: <span id="frame-alpha-val">${state.frame.alpha}</span>`;
        document.getElementById('prop-frame-radius').previousElementSibling.innerHTML =
            isEn ? `Corner radius: <span id="frame-radius-val">${state.frame.radius}</span> px` : `Скругление углов: <span id="frame-radius-val">${state.frame.radius}</span> px`;

        const btnCustomInp = document.getElementById('prop-btn-custom');
        if (btnCustomInp) {
            btnCustomInp.nextSibling.nodeValue = isEn ? ' Custom button background (Paint)' : ' Свой фон кнопки (Paint)';
        }
        const btnRadiusInp = document.getElementById('prop-btn-radius');
        if (btnRadiusInp) {
            btnRadiusInp.previousElementSibling.innerHTML = isEn
                ? `Button radius: <span id="btn-radius-val">${getSelected()?.btnRadius ?? 4}</span> px`
                : `Скругление кнопки: <span id="btn-radius-val">${getSelected()?.btnRadius ?? 4}</span> px`;
        }


        document.getElementById('prop-model-fov').previousElementSibling.innerHTML =
            isEn ? `Field of View (FOV): <span id="model-fov-val">${getSelected()?.fov || 45}</span>` : `Угол обзора (FOV): <span id="model-fov-val">${getSelected()?.fov || 45}</span>`;

        const modalHint = document.querySelector('#code-modal .hint');
        if (modalHint) {
            modalHint.innerHTML = isEn
                ? 'Paste this code into a client file (e.g. <code>lua/autorun/client/cl_menu.lua</code>):'
                : 'Вставьте этот код в клиентский файл (например, <code>lua/autorun/client/cl_menu.lua</code>):';
        }
        const customFontInp = document.getElementById('prop-font-custom');
        if (customFontInp) customFontInp.placeholder = isEn ? 'Custom .ttf font name' : 'Имя .ttf шрифта';

        localStorage.setItem('derma_editor_lang', lang);

        const frameBlurInp = document.getElementById('prop-frame-blur');
        if (frameBlurInp) {
            frameBlurInp.nextSibling.nodeValue = isEn ? ' Background Blur' : ' Размытие фона (Blur)';
        }
        const frameBlurAmtInp = document.getElementById('prop-frame-blur-amt');
        if (frameBlurAmtInp) {
            frameBlurAmtInp.previousElementSibling.innerHTML = isEn
                ? `Blur strength: <span id="frame-blur-val">${state.frame.blurAmt || 4}</span>`
                : `Сила размытия: <span id="frame-blur-val">${state.frame.blurAmt || 4}</span>`;
        }

        const progValInp = document.getElementById('prop-progress-val');
        if (progValInp) {
            progValInp.previousElementSibling.innerHTML = isEn
                ? `Progress (%): <span id="progress-val-display">${getSelected()?.progressVal ?? 65}</span>%`
                : `Заполнение (%): <span id="progress-val-display">${getSelected()?.progressVal ?? 65}</span>%`;
        }

        const frameChecks = [
            ['prop-frame-invisible', ' Invisible window (no bg & header)', ' Невидимое окно (без фона и шапки)'],
            ['prop-frame-draggable', ' Draggable', ' Перетаскиваемый (Draggable)'],
            ['prop-frame-closebtn', ' Show close button', ' Показывать кнопку закрытия'],
            ['prop-frame-mouse', ' Mouse input enabled', ' Используется мышью (MouseInput)'],
            ['prop-frame-keyboard', ' Keyboard input enabled', ' Используется клавиатурой (KeyboardInput)']
        ];
        frameChecks.forEach(([cid, enTxt, ruTxt]) => {
            const el = document.getElementById(cid);
            if (el) el.nextSibling.nodeValue = isEn ? enTxt : ruTxt;
        });


    }

    collectTextNodes(document.body);
    const savedLang = localStorage.getItem('derma_editor_lang') || 'ru';
    if (langSelect) {
        langSelect.value = savedLang;
        applyLanguage(savedLang);
        langSelect.addEventListener('change', () => applyLanguage(langSelect.value));
    }


    // ===== Сохранение и загрузка макета на компьютер (дата_название.json) =====
    const btnSaveJson = document.getElementById('btn-save-json');
    const btnLoadJson = document.getElementById('btn-load-json');
    const jsonFileInput = document.getElementById('json-file-input');

    // Скачивание файла вида YYYY-MM-DD_MainFrame.json на ПК
    btnSaveJson.addEventListener('click', () => {
        const now = new Date();
        const yyyy = now.getFullYear();
        const mm = String(now.getMonth() + 1).padStart(2, '0');
        const dd = String(now.getDate()).padStart(2, '0');
        const safeName = (state.frame.varname || 'DermaWindow').replace(/[^a-zA-Z0-9_-]/g, '');
        const fileName = `${yyyy}-${mm}-${dd}_${safeName}.json`;

        const payload = JSON.stringify({
            frame: state.frame,
            anim: state.anim,
            elements: state.elements,
            counter: state.counter
        }, null, 2);

        const blob = new Blob([payload], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        a.click();
        URL.revokeObjectURL(url);
    });

    // Открытие окна выбора файла на ПК
    btnLoadJson.addEventListener('click', () => {
        jsonFileInput.value = '';
        jsonFileInput.click();
    });

    // Чтение и восстановление макета из выбранного .json файла
    jsonFileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (ev) => {
            try {
                const loaded = JSON.parse(ev.target.result);
                if (!loaded.frame || !Array.isArray(loaded.elements)) {
                    alert('Неверный формат файла макета!');
                    return;
                }

                // Очищаем текущий холст
                frameBody.innerHTML = '';

                // Восстанавливаем состояние
                state.frame = loaded.frame;
                state.anim = loaded.anim || { type: 'none', dir: 'bottom', time: 0.4, cardRandom: true, cardAngle: 8 };
                state.elements = loaded.elements;
                state.counter = loaded.counter || (loaded.elements.length + 1);

                // Обновляем главное окно DFrame
                frameEl.style.width = state.frame.w + 'px';
                frameEl.style.height = state.frame.h + 'px';
                document.getElementById('frame-title-display').textContent = state.frame.text;
                frameBgInput.value = state.frame.bg || '#22262c';
                frameHeaderInput.value = state.frame.headerBg || '#1e6fb8';
                frameAlphaInput.value = state.frame.alpha ?? 240;
                frameRadiusInput.value = state.frame.radius ?? 4;
                frameBlurCheck.checked = Boolean(state.frame.blur);
                frameBlurAmtInput.value = state.frame.blurAmt || 4;
                frameBorderWInput.value = state.frame.borderW || 0;
                frameBorderColInput.value = state.frame.borderCol || '#1194f0';
                frameBorderColInput.value = state.frame.borderCol || '#1194f0';
                if (frameAnchorSelect) frameAnchorSelect.value = state.frame.anchor || 'center';
                if (frameInvisibleCheck) frameInvisibleCheck.checked = Boolean(state.frame.invisible);
                if (frameDraggableCheck) frameDraggableCheck.checked = state.frame.draggable !== false;
                if (frameCloseBtnCheck) frameCloseBtnCheck.checked = state.frame.closeBtn !== false;
                if (frameMouseCheck) frameMouseCheck.checked = state.frame.mouseInput !== false;
                if (frameKeyboardCheck) frameKeyboardCheck.checked = state.frame.keyboardInput !== false;
                updateFrameStyle();

                // Обновляем UI настроек анимации
                animType.value = state.anim.type;
                animDir.value = state.anim.dir;
                animTime.value = state.anim.time;
                document.getElementById('anim-time-val').textContent = Number(state.anim.time).toFixed(1);
                cardRandom.checked = state.anim.cardRandom;
                cardAngle.value = state.anim.cardAngle;
                document.getElementById('card-angle-val').textContent = state.anim.cardAngle;
                document.getElementById('card-angle-slider-wrap').classList.toggle('hidden', state.anim.cardRandom);
                updateAnimUI();

                // Воссоздаём все элементы с учётом вложенности (родители создаются первыми)
                const created = new Set(['frame']);
                let remaining = [...state.elements];
                while (remaining.length > 0) {
                    const nextPass = [];
                    let progress = false;
                    remaining.forEach(el => {
                        if (created.has(el.parentId)) {
                            renderElement(el);
                            created.add(el.id);
                            progress = true;
                        } else {
                            nextPass.push(el);
                        }
                    });
                    if (!progress) {
                        // Если у элемента потерялся родитель — привязываем к корню
                        nextPass.forEach(el => { el.parentId = 'frame'; renderElement(el); });
                        break;
                    }
                    remaining = nextPass;
                }

                recalculateLayout('frame');
                selectItem('frame');
            } catch (err) {
                alert('Ошибка при чтении JSON-файла: ' + err.message);
            }
        };
        reader.readAsText(file);
    });

    // ===== Дублирование элементов (кнопка + Ctrl+D) =====
    function duplicateElementById(sourceId) {
        if (!sourceId || sourceId === 'frame') return;
        const source = state.elements.find(e => e.id === sourceId);
        if (!source) return;

        let lastCloneId = null;

        function cloneBranch(origEl, targetParentId, isRootClone) {
            const newId = 'el_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
            const copy = JSON.parse(JSON.stringify(origEl));
            copy.id = newId;
            copy.parentId = targetParentId;
            copy.varname = origEl.type.slice(1) + state.counter++;

            // Если элемент без привязки Dock — сдвигаем копию на 10px, чтобы её было сразу видно
            if (isRootClone && (!copy.dock || copy.dock === 'NODOCK')) {
                copy.x = (copy.x || 0) + 10;
                copy.y = (copy.y || 0) + 10;
            }

            state.elements.push(copy);
            renderElement(copy);
            if (isRootClone) lastCloneId = newId;

            // Рекурсивно копируем всех вложенных детей (если это DPanel или DScrollPanel)
            state.elements
                .filter(child => child.parentId === origEl.id)
                .forEach(child => cloneBranch(child, newId, false));
        }

        cloneBranch(source, source.parentId, true);
        if (lastCloneId) {
            recalculateLayout(source.parentId);
            selectItem(lastCloneId);
        }
    }

    document.getElementById('btn-duplicate-el').addEventListener('click', () => {
        duplicateElementById(state.selectedId);
    });

    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.code === 'KeyD') {
            if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
            e.preventDefault();
            duplicateElementById(state.selectedId);
        }
    });

    // ===== Смена фона карт (bg1-5.png) и режим предпросмотра «Глаз» =====
    const bgSelect = document.getElementById('bg-select');
    const btnPreviewMode = document.getElementById('btn-preview-mode');
    const btnExitPreview = document.getElementById('btn-exit-preview');

    function setCanvasBackground(fileName) {
        if (!canvasArea) return;
        canvasArea.style.setProperty('--canvas-bg', `url('${fileName}')`);
        localStorage.setItem('derma_editor_bg', fileName);
    }

    if (bgSelect) {
        const savedBg = localStorage.getItem('derma_editor_bg') || 'bg1.png';
        bgSelect.value = savedBg;
        setCanvasBackground(savedBg);
        bgSelect.addEventListener('change', () => setCanvasBackground(bgSelect.value));
    }

    function togglePreviewMode(enable) {
        document.body.classList.toggle('preview-mode', enable);
        if (btnExitPreview) btnExitPreview.classList.toggle('hidden', !enable);
        // Если у окна выбрана анимация появления — проигрываем её при входе в предпросмотр
        if (enable && state.anim.type !== 'none') {
            playPreviewAnim();
        }
    }

    if (btnPreviewMode) {
        btnPreviewMode.addEventListener('click', () => togglePreviewMode(true));
    }

    if (btnExitPreview) {
        btnExitPreview.addEventListener('click', () => togglePreviewMode(false));
    }

    // Выход из режима чистого предпросмотра по клавише Escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && document.body.classList.contains('preview-mode')) {
            togglePreviewMode(false);
        }
    });

    // ===== Быстрое центрирование по X / Y, удаление по Delete и сдвиг стрелками =====
    document.getElementById('btn-center-x').addEventListener('click', () => {
        const data = getSelected();
        if (!data || data.id === 'frame' || data.dock !== 'NODOCK') return;
        const parentW = data.parentId === 'frame'
            ? state.frame.w
            : (state.elements.find(e => e.id === data.parentId)?.w || state.frame.w);
        data.x = Math.max(0, Math.round((parentW - data.w) / 2));
        updateElementDOM(frameBody.querySelector(`[data-id="${data.id}"]`), data);
        selectItem(data.id);
    });

    document.getElementById('btn-center-y').addEventListener('click', () => {
        const data = getSelected();
        if (!data || data.id === 'frame' || data.dock !== 'NODOCK') return;
        const parentH = data.parentId === 'frame'
            ? (state.frame.h - 24)
            : (state.elements.find(e => e.id === data.parentId)?.h || (state.frame.h - 24));
        data.y = Math.max(0, Math.round((parentH - data.h) / 2));
        updateElementDOM(frameBody.querySelector(`[data-id="${data.id}"]`), data);
        selectItem(data.id);
    });

    document.addEventListener('keydown', (e) => {
        if (document.body.classList.contains('preview-mode')) return;
        if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
        const data = getSelected();
        if (!data || data.id === 'frame') return;

        // Удаление выбранного элемента по клавише Delete
        if (e.key === 'Delete') {
            e.preventDefault();
            deleteElementById(data.id);
            return;
        }

        // Сдвиг элемента стрелками клавиатуры (на 10px, или на 1px с зажатым Shift)
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key) && data.dock === 'NODOCK') {
            e.preventDefault();
            const step = e.shiftKey ? 1 : 10;
            if (e.key === 'ArrowLeft') data.x = Math.max(0, data.x - step);
            if (e.key === 'ArrowRight') data.x += step;
            if (e.key === 'ArrowUp') data.y = Math.max(0, data.y - step);
            if (e.key === 'ArrowDown') data.y += step;
            updateElementDOM(frameBody.querySelector(`[data-id="${data.id}"]`), data);
            selectItem(data.id);
        }
    });

    window.addEventListener('resize', updateFrameStyle);
    selectItem('frame');
});
