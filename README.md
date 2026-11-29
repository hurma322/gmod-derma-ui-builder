# GMod Derma UI Builder — Visual GLua Code Generator

![Garry's Mod](https://shields.io)
![GLua](https://shields.io)
![HTML/CSS/JS](https://shields.io)

**[English](#english) | [Русский](#русский)**

---

## English

**GMod Derma UI Builder** is a free, browser-based visual editor for designing **Garry's Mod Derma VGUI interfaces** and custom **HUD elements**, exporting them into clean, ready-to-use client-side **GLua** code.

### ✨ Key Features
* **12 Derma VGUI Components**: `DFrame`, `DButton`, `DLabel`, `DImage`, `DNumSlider`, `DCheckBoxLabel`, `DTextEntry`, `DPanel`, `DScrollPanel`, `DComboBox`, `DModelPanel`, `DProgress`, and `DPropertySheet` (Tabs).
* **Flexible `DFrame` Setup (Menus & HUDs)**: Position `DFrame` at the center, top/bottom center, any of the 4 screen corners, or drag it freely (`X, Y`). Toggle **Invisible Window** mode (no background or header) and configure `Draggable`, `ShowCloseButton`, `MouseInput`, and `KeyboardInput` flags for non-blocking HUDs.
* **Hierarchy, Tabs & Nesting**: Drag-and-drop layers tree to nest widgets inside `DPanel`, `DScrollPanel`, or specific tabs of `DPropertySheet`, reorder Z-index / docking priority, rename variables in the inspector, and duplicate branches (`Ctrl + D`).
* **Smart Docking & Responsive Export**: Built-in `Dock` stack simulation (`TOP`, `BOTTOM`, `LEFT`, `RIGHT`, `FILL`) with `DockMargin` and `DockPadding` reset. Export in fixed pixels (`px`) or responsive screen ratios (`ScrW() / ScrH()`).
* **Custom Styling, Blur & Borders**: Customize `DFrame` colors, alpha transparency, corner radius, background blur (`pp/blurscreen`), and borders for windows, panels, custom buttons (`Hovered` state), and progress bars.
* **Typography**: Text alignment (`SetContentAlignment`), custom fonts (`surface.CreateFont`), responsive font scaling, and text outlines.
* **Open Animations**: Live preview and GLua export for **Slide** (4 directions), **Fade In** (`AlphaTo`), and **Card Deal** (with tilt angle and rotated click detection via `cam.PushModelMatrix`).
* **In-Game Preview Mode & Map Backgrounds**: Switch between 5 classic GMod map backgrounds (`gm_construct`, `rp_downtown`, `rp_bangclaw`, `gm_russia`, `gm_mallparking`) and toggle **Eye Mode** (`👁`) to hide all editor panels.
* **Save & Load Layouts**: Export projects to `YYYY-MM-DD_FrameName.json` and load them back anytime.
* **Bilingual UI**: Instant switching between **English** and **Russian**.

### ⌨️ Shortcuts
* `Ctrl + D` — Duplicate selected element (with children)
* `Delete` — Delete selected element
* `Arrow Keys` — Move element by `10px` (`Shift + Arrows` for `1px`)
* `Esc` — Exit Preview Mode (`👁`)

### ℹ️ Known Notes & Feedback
* **DProgress Corner Radius**: In the browser canvas preview, custom corner rounding (`Radius`) on `DProgress` bars may appear rectangular due to CSS layout constraints. However, the exported **GLua** code uses `draw.RoundedBox` and renders rounded progress bars accurately inside Garry's Mod.
* **Bug Reports**: Some bugs may still be present. Please do not leave dislikes — instead, report the bug (via GitHub Issues or comments) and describe how to reproduce it so I can fix it!

### 🚀 How to Use
1. Open `index.html` in your browser (or via GitHub Pages).
2. Add Derma elements from the left palette, align them on the grid, or organize them in the **Layers (Hierarchy)** tree.
3. Configure colors, fonts, `Dock` alignment, window position, and open animations in the right inspector panel.
4. Click **Generate GLua**, copy the code, and paste it into your client-side Lua file (e.g., `lua/autorun/client/cl_menu.lua`).

---

## Русский

**GMod Derma UI Builder** — это бесплатный визуальный веб-редактор для создания пользовательских интерфейсов **Derma VGUI и HUD-элементов в Garry's Mod** с автоматической генерацией чистого клиентского **GLua-кода**.

### ✨ Основные возможности
* **12 элементов Derma**: `DFrame`, `DButton`, `DLabel`, `DImage`, `DNumSlider`, `DCheckBoxLabel`, `DTextEntry`, `DPanel`, `DScrollPanel`, `DComboBox`, `DModelPanel`, `DProgress` и `DPropertySheet` (Вкладки).
* **Гибкая настройка `DFrame` (для меню и HUD)**: размещайте окно по центру, сверху/снизу по центру, в любом из 4 углов экрана или перетаскивайте мышью в произвольную точку `(X, Y)`. Включайте **Невидимое окно** (без фона и шапки) и настраивайте флаги `Draggable`, `ShowCloseButton`, `MouseInput` и `KeyboardInput`.
* **Дерево слоёв (Hierarchy), вкладки и вложенность**: перетаскивайте элементы внутрь `DPanel`, `DScrollPanel` или нужной вкладки `DPropertySheet`, меняйте порядок слоёв вверх/вниз, задавайте имена переменных в инспекторе и дублируйте элементы (`Ctrl + D`).
* **Умная привязка `Dock` и адаптивность**: честный расчёт стека `Dock` (`TOP`, `BOTTOM`, `LEFT`, `RIGHT`, `FILL`) с `DockMargin` и настройкой `DockPadding`. Экспорт в пикселях (`px`) или в процентах от разрешения экрана (`ScrW() / ScrH()`).
* **Стилизация, Blur и обводки**: настройка цветов, прозрачности, скругления углов, размытия заднего фона (`pp/blurscreen`) для `DFrame`, а также цветных обводок и кастомной отрисовки (`Paint`) для кнопок, панелей и прогресс-баров.
* **Типографика**: выравнивание текста (`SetContentAlignment`), выбор шрифтов (включая `Impact`, `Comic Sans MS`, `Roboto` и свои `.ttf`), адаптивный размер и контур (`outline`) через `surface.CreateFont`.
* **Анимации появления**: предпросмотр на холсте и экспорт в GLua для **Слайда** (4 стороны), **Затемнения** (`AlphaTo`) и **Раздачи карты** (вылет под углом с рабочими кликами по кнопкам через `cam.PushModelMatrix`).
* **Режим «Глаз» и фоны карт**: 5 предустановленных фонов карт (`gm_construct`, `rp_downtown`, `rp_bangclaw`, `gm_russia`, `gm_mallparking`) и кнопка чистого предпросмотра (`👁`), скрывающая интерфейс редактора.
* **Сохранение и загрузка макетов**: экспорт проекта в файл `ГГГГ-ММ-ДД_ИмяОкна.json` на компьютер и загрузка обратно в один клик.
* **Двуязычный интерфейс**: мгновенное переключение между **Русским** и **Английским** языками.

### ⌨️ Горячие клавиши
* `Ctrl + D` — Дублировать выбранный элемент (вместе с вложенными слоями)
* `Delete` — Удалить выбранный элемент
* `Стрелки` — Сдвинуть элемент на `10px` (`Shift + Стрелки` — на `1px`)
* `Esc` — Выйти из режима чистого предпросмотра (`👁`)

### ℹ️ Известные особенности и обратная связь
* **Скругление углов у `DProgress`**: на холсте в браузере радиус скругления (`Radius`) прогресс-бара может не отображаться визуально из-за особенностей вёрстки предпросмотра. При этом в сгенерированном **GLua-коде** используется `draw.RoundedBox`, поэтому в самом Garry's Mod прогресс-бар отрисовывается со скруглёнными краями корректно.
* **Если нашли баг**: в редакторе могут присутствовать баги, поэтому прошу не ставить дизлайки, а рассказать о баге (в Issues или в комментариях) и описать, как он работает, чтобы я мог его исправить.

### 📁 Структура проекта
* `index.html` — разметка интерфейса редактора.
* `style.css` — тема в стиле Garry's Mod и анимации предпросмотра.
* `script.js` — логика холста, дерева слоёв, локализации и генератора GLua.
* `bg1.png` – `bg5.png` — фоновые скриншоты карт Garry's Mod.
