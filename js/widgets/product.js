(function () {
  var runtime = window.InlineWidgets && window.InlineWidgets.runtime;
  if (!runtime || typeof runtime.registerRenderer !== "function") {
    return;
  }

  var addListener = runtime.addListener;
  var buildBridgeUrl = runtime.buildBridgeUrl;
  var escapeHtml = runtime.escapeHtml;
  var findById = runtime.findById;
  var initXnSlider = runtime.initXnSlider;
  var metricCard = runtime.metricCard;
  var patchStableDom = runtime.patchStableDom;
  var productShell = runtime.productShell;
  var productThemes = runtime.productThemes;
  var requestJson = runtime.requestJson;
  var runCleanups = runtime.runCleanups;
  var saveSettings = runtime.saveSettings;
  var settingValue = runtime.settingValue;
  var statusPill = runtime.statusPill;
  var text = runtime.text;

  function mountThemeStudioWidget(widget, container, env) {
    var cleanups = [];
    var redrawPending = false;
    var redrawTimerId = 0;
    var destroyed = false;
    var creatingGameProfile = false;
    var gameProfileNotice = "";

    function focusedFormControl() {
      var active = document.activeElement;
      return active && container.contains(active) && active.matches("input, textarea, select");
    }

    function requestRedraw() {
      if (focusedFormControl()) {
        redrawPending = true;
        return;
      }
      redrawPending = false;
      redraw();
    }

    function schedulePendingRedraw() {
      if (redrawTimerId) {
        window.clearTimeout(redrawTimerId);
      }
      redrawTimerId = window.setTimeout(function () {
        redrawTimerId = 0;
        if (!destroyed && redrawPending && !focusedFormControl()) {
          requestRedraw();
        }
      }, 0);
    }

    function redraw() {
      var themes = productThemes(env);
      var activeTheme = settingValue(env, "themeId", "focus");
      var activePreset = findById(themes, activeTheme);
      var accentMode = settingValue(env, "accentMode", "preset") === "custom" ? "custom" : "preset";
      var customAccent = settingValue(env, "customAccentColor", activePreset.accent || "#2b4d7d");
      var intensity = settingValue(env, "animationIntensity", "100");
      var opacity = settingValue(env, "dashboardOpacity", "100");
      var dashboard = env.bridgeConfig && env.bridgeConfig.dashboard ? env.bridgeConfig.dashboard : {};
      var readability = settingValue(env, "themeReadability", text(dashboard.themeReadability, "normal"));
      var textSize = settingValue(env, "textSize", "normal");
      var performanceBudget = settingValue(env, "performanceBudget", text(dashboard.performanceBudget, "balanced"));
      var gameModeAutoTune = settingValue(env, "gameModeAutoTune", dashboard.gameModeAutoTune === false ? "0" : "1");
      var gameModeAutoFace = settingValue(env, "gameModeAutoFace", "1");
      var profileName = typeof env.activeProfileName === "function" ? env.activeProfileName() : "";
      // A running game that shares the Gaming Profile can be given its own.
      var unprofiledGame = typeof env.gameWithoutProfile === "function" ? env.gameWithoutProfile() : null;

      patchStableDom(container, productShell(
        "Visual style",
        "Theme Studio",
        "Choose a Constellation palette and adjust this companion display's accent, transparency, and motion intensity.",
        activePreset.name,
        "good",
        '<div class="product-theme-picker">' +
        (profileName ? '<p class="inline-copy product-theme-owner">Theme for: <strong>' + escapeHtml(profileName) + '</strong></p>' : '') +
        (unprofiledGame
          ? '<div class="product-game-profile"><button class="inline-button" type="button" data-action="create-game-profile"' + (creatingGameProfile ? ' disabled' : '') + '>' +
              escapeHtml(creatingGameProfile ? "Creating Profile" : "Create a Profile for " + unprofiledGame.name) + '</button>' +
              '<span class="inline-copy">' + escapeHtml(gameProfileNotice || "Gives this game its own theme. Other games keep " + (profileName || "Gaming") + ".") + '</span></div>'
          : (gameProfileNotice ? '<p class="inline-copy product-game-profile" role="status">' + escapeHtml(gameProfileNotice) + '</p>' : '')) +
        '<div class="product-theme-grid" role="radiogroup" aria-label="Theme">' +
          themes.map(function (theme) {
            return '' +
              '<button class="product-swatch' + (theme.id === activeTheme ? " is-selected" : "") + '" type="button" role="radio" aria-checked="' + (theme.id === activeTheme ? "true" : "false") + '" aria-pressed="' + (theme.id === activeTheme ? "true" : "false") + '" data-theme="' + escapeHtml(theme.id) + '">' +
                '<span class="product-swatch__chip" style="--swatch-bg:' + escapeHtml(theme.page || "var(--theme-surface-elevated)") + ';--swatch-a:' + escapeHtml(theme.accent || "#2b4d7d") + ';--swatch-b:' + escapeHtml(theme.secondary || theme.accent || "#2b4d7d") + ';--swatch-surface:' + escapeHtml(theme.surface || theme.page || "var(--theme-surface-elevated)") + ';--swatch-text:' + escapeHtml(theme.text || "var(--theme-text)") + '"></span>' +
                '<strong>' + escapeHtml(theme.name) + '</strong>' +
              '</button>';
          }).join("") +
        '</div></div>' +
        '<form class="inline-form product-control-panel" data-form="theme-studio">' +
          '<div class="inline-form-grid inline-form-grid--2">' +
            '<label class="inline-field"><span>Accent</span><select class="inline-select" name="accentMode"><option value="preset"' + (accentMode === "preset" ? " selected" : "") + '>Theme preset</option><option value="custom"' + (accentMode === "custom" ? " selected" : "") + '>Custom accent</option></select></label>' +
            '<label class="inline-field"><span>Custom accent</span><input class="inline-input product-color-input" type="color" name="customAccentColor" value="' + escapeHtml(customAccent) + '"' + (accentMode === "custom" ? "" : " disabled") + '></label>' +
          '</div>' +
          '<div class="inline-form-grid inline-form-grid--2">' +
            '<label class="inline-field"><span>Readability</span><select class="inline-select" name="themeReadability">' +
              '<option value="normal"' + (readability === "normal" ? " selected" : "") + '>Normal</option>' +
              '<option value="clean"' + (readability === "clean" ? " selected" : "") + '>Clean</option>' +
              '<option value="high-contrast"' + (readability === "high-contrast" ? " selected" : "") + '>High contrast</option>' +
              '<option value="visor"' + (readability === "visor" ? " selected" : "") + '>Visor</option>' +
            '</select></label>' +
            // Three choices, so three buttons: one tap, where a dropdown takes two.
            '<div class="inline-field product-segmented" role="radiogroup" aria-label="Text size"><span>Text size</span><div class="product-segments">' +
              [["normal", "Normal"], ["large", "Large"], ["larger", "Extra large"]].map(function (choice) {
                return '<label class="product-segment"><input type="radio" name="textSize" value="' + choice[0] + '"' + (textSize === choice[0] || (choice[0] === "normal" && textSize !== "large" && textSize !== "larger") ? " checked" : "") + '><span>' + choice[1] + '</span></label>';
              }).join("") +
            '</div></div>' +
            '<label class="inline-field"><span>Performance</span><select class="inline-select" name="performanceBudget">' +
              '<option value="balanced"' + (performanceBudget === "balanced" ? " selected" : "") + '>Balanced</option>' +
              '<option value="battery"' + (performanceBudget === "battery" ? " selected" : "") + '>Quiet</option>' +
              '<option value="game"' + (performanceBudget === "game" ? " selected" : "") + '>Game</option>' +
              '<option value="max"' + (performanceBudget === "max" ? " selected" : "") + '>Max</option>' +
            '</select></label>' +
          '</div>' +
          '<div class="inline-form-grid inline-form-grid--2">' +
            '<label class="inline-field"><span>Game tune</span><select class="inline-select" name="gameModeAutoTune">' +
              '<option value="1"' + (gameModeAutoTune !== "0" ? " selected" : "") + '>On</option>' +
              '<option value="0"' + (gameModeAutoTune === "0" ? " selected" : "") + '>Off</option>' +
            '</select></label>' +
          '</div>' +
          '<label class="inline-field"><span>Open active game automatically</span><select class="inline-select" name="gameModeAutoFace"><option value="1"' + (gameModeAutoFace !== "0" ? " selected" : "") + '>On</option><option value="0"' + (gameModeAutoFace === "0" ? " selected" : "") + '>Off</option></select></label>' +
          '<div class="product-range-grid">' +
            '<label class="inline-field product-range-field"><span>Motion ' + escapeHtml(intensity) + '%</span><input class="inline-range" type="range" name="animationIntensity" min="0" max="140" aria-label="Animation intensity" value="' + escapeHtml(intensity) + '"></label>' +
            '<label class="inline-field product-range-field"><span>Opacity ' + escapeHtml(opacity) + '%</span><input class="inline-range" type="range" name="dashboardOpacity" min="35" max="100" aria-label="Dashboard opacity" value="' + escapeHtml(opacity) + '"></label>' +
          '</div>' +
          '<button class="inline-button" type="button" data-opacity-reset>Reset opacity</button>' +
          '</form>'
      ));
      initXnSlider(container);
    }

    function selectPreset(themeId) {
      saveSettings(env, {
        themeSchemaVersion: "2",
        themeId: String(themeId || "focus"),
        accentMode: "preset",
        customAccentColor: "",
        accentColor: ""
      });
      if (typeof env.saveProfileTheme === "function") {
        env.saveProfileTheme(String(themeId || "focus"));
      }
    }

    addListener(cleanups, container, "click", function (event) {
      var create = event.target && event.target.closest ? event.target.closest('[data-action="create-game-profile"]') : null;
      if (create && container.contains(create)) {
        if (creatingGameProfile || typeof env.createGameProfile !== "function") {
          return;
        }
        creatingGameProfile = true;
        gameProfileNotice = "";
        requestRedraw();
        env.createGameProfile().then(function (profileName) {
          gameProfileNotice = profileName ? "Created. Pick a theme for " + profileName + "." : "Created. It takes over when Profiles switch automatically.";
        }, function (error) {
          gameProfileNotice = error && error.message ? error.message : "The Profile could not be created.";
        }).then(function () {
          creatingGameProfile = false;
          if (!destroyed) {
            requestRedraw();
          }
        });
        return;
      }
      var reset = event.target && event.target.closest ? event.target.closest("[data-opacity-reset]") : null;
      if (reset && container.contains(reset)) {
        saveSettings(env, { dashboardOpacity: "100" });
        requestRedraw();
        return;
      }
      var target = event.target && event.target.closest ? event.target.closest(".product-swatch[data-theme]") : null;
      var theme;
      if (!target || !container.contains(target)) {
        return;
      }

      theme = findById(productThemes(env), target.getAttribute("data-theme"));
      selectPreset(theme.id);
      gameProfileNotice = "";
      requestRedraw();
    });

    addListener(cleanups, container, "input", function (event) {
      var form = event.target && event.target.form;
      var name = event.target && event.target.name;
      if (!form || form.getAttribute("data-form") !== "theme-studio") {
        return;
      }
      if (name === "customAccentColor" && form.elements.accentMode.value === "custom") {
        saveSettings(env, { accentMode: "custom", customAccentColor: String(event.target.value || "") });
      } else if (name === "animationIntensity" || name === "dashboardOpacity") {
        var rangeValues = {};
        rangeValues[name] = String(event.target.value || "");
        saveSettings(env, rangeValues);
      }
    });

    addListener(cleanups, container, "change", function (event) {
      var form = event.target && event.target.form;
      var name = event.target && event.target.name;
      if (!form || form.getAttribute("data-form") !== "theme-studio") {
        return;
      }
      if (name === "accentMode") {
        form.elements.customAccentColor.disabled = event.target.value !== "custom";
        if (event.target.value === "custom") {
          var selectedPreset = findById(productThemes(env), settingValue(env, "themeId", "focus"));
          saveSettings(env, { accentMode: "custom", customAccentColor: String(form.elements.customAccentColor.value || selectedPreset.accent || "#2b4d7d") });
        } else {
          saveSettings(env, { accentMode: "preset", customAccentColor: "", accentColor: "" });
        }
      } else if (name === "themeReadability" || name === "textSize" || name === "performanceBudget" || name === "gameModeAutoTune" || name === "gameModeAutoFace") {
        var choiceValues = {};
        choiceValues[name] = String(event.target.value || "");
        saveSettings(env, choiceValues);
      }
      requestRedraw();
    });

    addListener(cleanups, container, "focusout", function () {
      if (redrawPending) {
        schedulePendingRedraw();
      }
    });

    redraw();
    return {
      refresh: function () {
        requestRedraw();
        return Promise.resolve();
      },
      destroy: function () {
        destroyed = true;
        if (redrawTimerId) {
          window.clearTimeout(redrawTimerId);
          redrawTimerId = 0;
        }
        runCleanups(cleanups);
        patchStableDom(container, "");
      }
    };
  }

  function mountLayoutEditorWidget(widget, container, env) {
    var cleanups = [];
    var draggingId = "";
    var statusMessage = "Changes save automatically.";

    function widgetRows() {
      return typeof env.getVisibleWidgets === "function" ? env.getVisibleWidgets() : [];
    }

    function sectionLayout() {
      return window.AuxoraNavigation.normalizeSectionLayout(settingValue(env, "sectionOrder", "[]"), settingValue(env, "hiddenSections", "[]"));
    }

    function renderSections() {
      var layout = sectionLayout();
      return '<section class="product-section-layout" aria-labelledby="section-layout-title"><h2 id="section-layout-title">Sections on EDGE</h2><p>Choose the sections shown in navigation and their order. Settings is always available.</p><ol data-section-order>' + layout.order.map(function (id, index) {
        var section = window.AuxoraNavigation.sections.filter(function (entry) { return entry.id === id; })[0];
        return '<li data-section-item="' + id + '" data-ui-key="section-layout-' + id + '"><label class="product-section-visible"><input type="checkbox" data-section-visible="' + id + '"' + (layout.hidden.indexOf(id) === -1 ? ' checked' : '') + '><span>' + escapeHtml(section.label) + '</span></label><div class="inline-actions"><button class="inline-button" type="button" data-section-action="earlier" data-id="' + id + '" aria-label="Move ' + escapeHtml(section.label) + ' earlier"' + (index === 0 ? ' disabled' : '') + '>Earlier</button><button class="inline-button" type="button" data-section-action="later" data-id="' + id + '" aria-label="Move ' + escapeHtml(section.label) + ' later"' + (index === layout.order.length - 1 ? ' disabled' : '') + '>Later</button></div></li>';
      }).join('') + '</ol><button class="inline-button" type="button" data-section-action="reset">Restore default sections</button></section>';
    }

    function activeMode() {
      var scenes = env.bridgeConfig && env.bridgeConfig.scenes ? env.bridgeConfig.scenes : {};
      var profiles = Array.isArray(scenes.profiles) ? scenes.profiles : [];
      var defaults = {
        "scene-work": { name: "Work", widgets: ["home", "calendar", "system", "audio", "quick-actions"] },
        "scene-gaming": { name: "Gaming", widgets: ["home", "game-mode", "system", "network", "audio"] },
        "scene-media": { name: "Media", widgets: ["home", "audio", "hue", "weather"] },
        "scene-night": { name: "Night", widgets: ["home", "audio", "weather", "calendar", "hue"] },
        "scene-home": { name: "Home", widgets: ["home", "hue", "network", "weather", "calendar"] }
      };
      var fallback = defaults[scenes.activeSceneId] || defaults["scene-work"];
      var active = profiles.filter(function (scene) {
        return scene && scene.id === scenes.activeSceneId;
      })[0];
      var name = text(active && active.name, fallback.name);
      return {
        label: /profile$/i.test(name) ? name : name + " Profile",
        widgets: active && Array.isArray(active.widgets) ? active.widgets : fallback.widgets
      };
    }

    function saveOrder(ids, message) {
      saveSettings(env, { layoutOrder: ids.join(",") });
      statusMessage = message || "Order saved.";
      redraw();
    }

    function redraw() {
      var rows = widgetRows();
      var mode = activeMode();
      var pinned = settingValue(env, "pinnedWidgets", "").split(",").filter(Boolean);
      var hidden = settingValue(env, "hiddenWidgets", "").split(",").filter(Boolean);
      var columnRows = Math.max(1, Math.ceil(rows.length / 2));
      patchStableDom(container, productShell(
        "Auto-saved layout",
        "Layout Editor",
        "Arrange panels for this Profile. Use the plain controls below or drag a row.",
        rows.length + " panels",
        "good",
        renderSections() +
        '<div class="product-layout-guide" aria-label="How the layout controls work">' +
          '<div><strong>Editing</strong><span>' + escapeHtml(mode.label) + '<br>Changes save automatically.</span></div>' +
          '<div><strong>Order</strong><span>Drag a row, or use Earlier and Later.</span></div>' +
          '<div><strong>Appears</strong><span>Choose Home, Section only, or hidden on Home in this Profile.</span></div>' +
        '</div>' +
        '<ol class="product-layout-list" aria-label="Panel order" style="--layout-column-rows:' + columnRows + '">' +
          rows.map(function (row, index) {
            var rowTitle = escapeHtml(row.title);
            var isHidden = hidden.indexOf(row.id) !== -1;
            var isModePanel = mode.widgets.indexOf(row.id) !== -1;
            var isPinned = pinned.indexOf(row.id) !== -1;
            var needsSetupForHome = ["weather", "calendar", "hue"].indexOf(row.id) !== -1 && row.configured === false;
            var placementValue = isHidden ? "hidden" : (isModePanel || isPinned) ? "home" : "library";
            var placement = isHidden
              ? "Hidden on Home in " + mode.label
              : (isModePanel || isPinned) && needsSetupForHome
              ? "Needs setup before it can appear on Home"
              : isModePanel
              ? "Included on Home by " + mode.label
              : isPinned
              ? "Home shortcut"
              : "Section only";
            return '' +
              '<li class="product-layout-row' + (isHidden ? " is-hidden" : "") + '" data-ui-key="layout-row-' + escapeHtml(row.id) + '" data-layout-item="' + escapeHtml(row.id) + '">' +
                '<span class="product-layout-row__handle" draggable="true" title="Drag to reorder" aria-label="Position ' + (index + 1) + '; drag to reorder"><strong>' + (index + 1) + '</strong><span aria-hidden="true">⠿</span></span>' +
                '<div class="product-layout-row__title"><strong>' + rowTitle + '</strong><span>' + escapeHtml(placement) + '</span></div>' +
                '<div class="product-layout-row__actions">' +
                  '<div class="product-layout-row__move" role="group" aria-label="Order for ' + rowTitle + '">' +
                    '<button class="inline-button" type="button" data-ui-key="layout-earlier-' + escapeHtml(row.id) + '" data-layout-action="earlier" data-id="' + escapeHtml(row.id) + '" aria-label="' + escapeHtml("Move " + row.title + " earlier") + '" title="Move earlier"' + (index === 0 ? " disabled" : "") + '>↑ <span>Earlier</span></button>' +
                    '<button class="inline-button" type="button" data-ui-key="layout-later-' + escapeHtml(row.id) + '" data-layout-action="later" data-id="' + escapeHtml(row.id) + '" aria-label="' + escapeHtml("Move " + row.title + " later") + '" title="Move later"' + (index === rows.length - 1 ? " disabled" : "") + '>↓ <span>Later</span></button>' +
                  '</div>' +
                  '<label class="product-layout-row__placement"><span>Appears</span><select class="inline-select" data-ui-key="layout-placement-' + escapeHtml(row.id) + '" data-layout-placement data-id="' + escapeHtml(row.id) + '" aria-label="Where ' + rowTitle + ' appears">' +
                    '<option value="home"' + (placementValue === "home" ? " selected" : "") + '>' + (needsSetupForHome ? "Home after setup" : "On Home") + '</option>' +
                    (isModePanel ? "" : '<option value="library"' + (placementValue === "library" ? " selected" : "") + '>Section only</option>') +
                    '<option value="hidden"' + (placementValue === "hidden" ? " selected" : "") + '>Hidden on Home</option>' +
                  '</select></label>' +
                '</div>' +
              '</li>';
          }).join("") +
        '</ol>' +
        '<div class="product-layout-footer">' +
          '<span role="status" aria-live="polite" data-layout-live>' + escapeHtml(statusMessage) + '</span>' +
          '<button class="inline-button" type="button" data-layout-action="reset">Restore default order</button>' +
        '</div>'
      ));
    }

    addListener(cleanups, container, "click", function (event) {
      var button = event.target && event.target.closest ? event.target.closest("[data-section-action]") : null;
      if (!button || !container.contains(button)) { return; }
      var action = button.getAttribute("data-section-action");
      var layout = sectionLayout();
      if (action === "reset") {
        saveSettings(env, { sectionOrder: "[]", hiddenSections: "[]" });
        statusMessage = "Default sections restored.";
      } else {
        var id = button.getAttribute("data-id");
        var index = layout.order.indexOf(id);
        var swap = action === "earlier" ? index - 1 : action === "later" ? index + 1 : -1;
        if (index < 0 || swap < 0 || swap >= layout.order.length) { return; }
        layout.order.splice(index, 1);
        layout.order.splice(swap, 0, id);
        saveSettings(env, { sectionOrder: JSON.stringify(layout.order) });
        statusMessage = "Section order saved.";
      }
      redraw();
    });

    addListener(cleanups, container, "change", function (event) {
      var checkbox = event.target && event.target.closest ? event.target.closest("[data-section-visible]") : null;
      if (!checkbox || !container.contains(checkbox)) { return; }
      var layout = sectionLayout();
      var id = checkbox.getAttribute("data-section-visible");
      if (layout.order.indexOf(id) === -1) { return; }
      layout.hidden = layout.hidden.filter(function (entry) { return entry !== id; });
      if (!checkbox.checked) { layout.hidden.push(id); }
      saveSettings(env, { hiddenSections: JSON.stringify(layout.hidden) });
      statusMessage = "Section visibility saved.";
      redraw();
    });

    addListener(cleanups, container, "click", function (event) {
      var button = event.target && event.target.closest ? event.target.closest("[data-layout-action]") : null;
      var action;
      var id;
      var rows;
      var ids;
      var index;
      var swap;
      if (!button) {
        return;
      }

      action = button.getAttribute("data-layout-action");
      if (action === "reset") {
        saveSettings(env, { layoutOrder: "" });
        statusMessage = "Default panel order restored.";
        redraw();
        return;
      }

      id = button.getAttribute("data-id");
      rows = widgetRows();
      ids = rows.map(function (row) {
        return row.id;
      });
      index = ids.indexOf(id);
      if (index === -1) {
        return;
      }

      if (action !== "earlier" && action !== "later") {
        return;
      }

      swap = action === "earlier" ? index - 1 : index + 1;
      if (swap < 0 || swap >= ids.length) {
        return;
      }

      ids.splice(index, 1);
      ids.splice(swap, 0, id);
      saveOrder(ids, rows[index].title + " moved to position " + (swap + 1) + " of " + ids.length + ".");
    });

    addListener(cleanups, container, "change", function (event) {
      var select = event.target && event.target.closest ? event.target.closest("[data-layout-placement]") : null;
      var id;
      var value;
      var rows;
      var row;
      if (!select) {
        return;
      }

      id = select.getAttribute("data-id");
      value = select.value;
      rows = widgetRows();
      row = rows.filter(function (item) { return item.id === id; })[0];

      if (select.hasAttribute("data-layout-placement")) {
        var modeWidgets = activeMode().widgets;
        var pinnedWidgets = settingValue(env, "pinnedWidgets", "").split(",").filter(Boolean);
        var hiddenWidgets = settingValue(env, "hiddenWidgets", "").split(",").filter(Boolean);
        if (["home", "library", "hidden"].indexOf(value) === -1 || (value === "library" && modeWidgets.indexOf(id) !== -1)) {
          return;
        }

        pinnedWidgets = pinnedWidgets.filter(function (item) { return item !== id; });
        hiddenWidgets = hiddenWidgets.filter(function (item) { return item !== id; });
        if (value === "home" && modeWidgets.indexOf(id) === -1) {
          pinnedWidgets.push(id);
        } else if (value === "hidden") {
          hiddenWidgets.push(id);
        }
        saveSettings(env, {
          pinnedWidgets: pinnedWidgets.join(","),
          hiddenWidgets: hiddenWidgets.join(",")
        });
        statusMessage = (row ? row.title : "Panel") + (value === "home"
          ? (["weather", "calendar", "hue"].indexOf(id) !== -1 && row && row.configured === false ? " will appear on Home after setup." : " will appear on Home.")
          : value === "library"
          ? " will appear only in its section."
          : " is hidden on Home in " + activeMode().label + ".");
        redraw();
        return;
      }

    });

    addListener(cleanups, container, "dragstart", function (event) {
      var item = event.target && event.target.closest ? event.target.closest("[data-layout-item]") : null;
      if (!item) {
        return;
      }

      draggingId = item.getAttribute("data-layout-item") || "";
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", draggingId);
      }
    });

    addListener(cleanups, container, "dragover", function (event) {
      if (draggingId && event.target && event.target.closest && event.target.closest("[data-layout-item]")) {
        event.preventDefault();
      }
    });

    addListener(cleanups, container, "drop", function (event) {
      var target = event.target && event.target.closest ? event.target.closest("[data-layout-item]") : null;
      var targetId;
      var ids;
      var fromIndex;
      var toIndex;
      if (!draggingId || !target) {
        return;
      }

      event.preventDefault();
      targetId = target.getAttribute("data-layout-item");
      ids = widgetRows().map(function (row) {
        return row.id;
      });
      fromIndex = ids.indexOf(draggingId);
      toIndex = ids.indexOf(targetId);
      if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) {
        draggingId = "";
        return;
      }

      ids.splice(fromIndex, 1);
      ids.splice(toIndex, 0, draggingId);
      statusMessage = "Panel moved to position " + (toIndex + 1) + " of " + ids.length + ".";
      draggingId = "";
      saveOrder(ids, statusMessage);
    });

    addListener(cleanups, container, "dragend", function () {
      draggingId = "";
    });

    redraw();
    return {
      refresh: function () {
        redraw();
        return Promise.resolve();
      },
      destroy: function () {
        runCleanups(cleanups);
        patchStableDom(container, "");
      }
    };
  }

  function mountUpdatesWidget(widget, container, env) {
    var cleanups = [];
    var buildVersion = text(env.bridgeApp && env.bridgeApp.version, "");
    var normalizeReleaseChannel = typeof env.normalizeReleaseChannel === "function"
      ? env.normalizeReleaseChannel
      : function (value) {
        return ["stable", "beta", "nightly"].indexOf(value) === -1 ? "stable" : value;
      };
    var isPrereleaseBuild = buildVersion.indexOf("-") !== -1;
    var isNightlyBuild = /-.*nightly/i.test(buildVersion);
    var availableChannels = isNightlyBuild
      ? [{ value: "nightly", label: "Nightly" }]
      : isPrereleaseBuild
        ? [{ value: "beta", label: "Beta" }, { value: "nightly", label: "Nightly" }]
        : [{ value: "stable", label: "Stable" }, { value: "beta", label: "Beta" }, { value: "nightly", label: "Nightly" }];
    var dashboard = env.bridgeConfig && env.bridgeConfig.dashboard ? env.bridgeConfig.dashboard : {};
    var initialChannel = normalizeReleaseChannel(settingValue(env, "releaseChannel", settingValue(env, "updateChannel", text(dashboard.releaseChannel, "stable"))));
    var state = {
      latest: "",
      current: "",
      updateAvailable: false,
      downloadAllowed: false,
      checked: false,
      versionComparisonKnown: false,
      versionRelation: "unknown",
      latestUrl: "https://github.com/SilverFuel/xeneon-widgets/releases",
      downloadUrl: "",
      macUrl: "",
      hashStatus: "missing",
      signatureStatus: "missing",
      verificationStatus: "not-verified",
      trusted: false,
      channel: initialChannel,
      rollback: {
        supported: false,
        configured: false,
        message: "Automatic rollback is not included in this beta. Keep the previous verified installer if you need to return to an earlier build."
      },
      message: "Check the release feed when you are ready to update.",
      statusText: "Not checked",
      statusTone: "muted",
      busy: false
    };

    function redraw() {
      var canOfferInstaller = state.checked && state.downloadAllowed && state.versionRelation === "newer" && state.updateAvailable && state.trusted && Boolean(state.downloadUrl);
      var canOfferMac = state.checked && state.downloadAllowed && state.versionRelation === "newer" && state.updateAvailable && state.trusted && Boolean(state.macUrl);
      var installerState = !state.checked ? "Not checked"
        : state.versionRelation === "older" ? "Feed behind"
          : state.versionRelation === "current" ? "Current"
            : !state.downloadUrl ? "Missing"
              : state.trusted ? "Verified" : "Unverified";
      var installerCopy = state.versionRelation === "older"
        ? "The public feed is older than this installed build. Downgrade links are hidden."
        : canOfferInstaller ? "Verified newer Windows installer" : state.downloadUrl ? "Direct download stays hidden until a newer artifact is verified." : "No newer Windows installer was found.";
      if (typeof env.publishStatus === "function") {
        env.publishStatus(state.statusText === "Up to date" || state.statusText === "Update available" ? "Ready" : state.statusText === "Check failed" ? "Degraded" : state.statusText, state.statusTone, state.message);
      }
      var channel = normalizeReleaseChannel(state.channel);
      var updateNotifications = settingValue(env, "updateNotifications", "0") === "1";
      state.channel = channel;
      patchStableDom(container, productShell(
        "Release checks",
        "Updates",
        "Review the public release feed from the local host. Auxora does not install updates automatically.",
        state.statusText,
        state.statusTone,
        '<div class="inline-grid inline-grid--4 inline-grid--updates">' +
          metricCard("Current build", state.current || env.assetRevision || "local", "Installed host version", null) +
          metricCard("Latest release", state.latest || "Not checked", state.updateAvailable ? "Newer than your installed build" : state.message, null) +
          metricCard("Installer", installerState, installerCopy, null) +
          metricCard("Trust", state.trusted ? "Verified" : "Not verified", state.trusted ? "The installed trust policy verified this release." : "Proof files: hash " + state.hashStatus + " / signature " + state.signatureStatus + ". Auxora has not verified the downloaded bytes.", null) +
          metricCard("Rollback", state.rollback.supported === true && state.rollback.configured ? "Ready" : "Manual only", state.rollback.message, null) +
        '</div>' +
        '<form class="inline-form product-control-panel product-control-panel--updates" data-form="updates">' +
          '<label class="inline-field"><span>Release channel</span><select class="inline-select" name="releaseChannel">' +
            availableChannels.map(function (option) {
              return '<option value="' + option.value + '"' + (channel === option.value ? " selected" : "") + '>' + option.label + '</option>';
            }).join("") +
          '</select></label>' +
          '<label class="inline-field inline-field--checkbox"><input type="checkbox" name="updateNotifications"' + (updateNotifications ? " checked" : "") + '> <span>Check for updates when the dashboard starts</span></label>' +
        '</form>' +
        '<p class="inline-copy">Auxora does not install updates automatically. Open releases to review the download and verification instructions.</p>' +
        '<div class="inline-actions">' +
          '<button class="inline-button is-primary" type="button" data-action="check-release"' + (state.busy ? " disabled" : "") + '>Check releases</button>' +
          (canOfferInstaller ? '<a class="inline-button" href="' + escapeHtml(state.downloadUrl) + '" target="_blank" rel="noreferrer">Download verified update</a>' : '') +
          (canOfferMac ? '<a class="inline-button" href="' + escapeHtml(state.macUrl) + '" target="_blank" rel="noreferrer">Download verified Mac update</a>' : '') +
          '<a class="inline-button" href="' + escapeHtml(state.latestUrl) + '" target="_blank" rel="noreferrer">Open releases</a>' +
        '</div>' +
        '<div class="product-checklist">' +
          '<span>Hash ' + escapeHtml(state.hashStatus) + '</span><span>Signature ' + escapeHtml(state.signatureStatus) + '</span><span>Versioned setup EXE</span><span>Manual rollback only</span>' +
        '</div>'
      ));
    }

    function checkLatestRelease() {
      state.busy = true;
      state.statusText = "Checking";
      state.statusTone = "warn";
      redraw();

      requestJson(buildBridgeUrl(env, "/api/releases/latest", { channel: state.channel }), {}, 10000).then(function (payload) {
        state.busy = false;
        state.latest = text(payload && (payload.latestVersion || payload.tag_name || payload.name), "No release tag");
        state.current = text(payload && payload.currentVersion, state.current);
        state.channel = normalizeReleaseChannel(text(payload && payload.channel, state.channel));
        state.updateAvailable = Boolean(payload && payload.updateAvailable);
        state.checked = true;
        state.versionComparisonKnown = Boolean(payload && payload.versionComparisonKnown);
        state.versionRelation = text(payload && payload.versionRelation, state.versionComparisonKnown ? (state.updateAvailable ? "newer" : "current") : "unknown");
        state.downloadAllowed = payload && Object.prototype.hasOwnProperty.call(payload, "downloadAllowed")
          ? Boolean(payload.downloadAllowed)
          : state.updateAvailable && state.versionRelation === "newer";
        if (state.versionRelation !== "older") {
          state.latestUrl = text(payload && (payload.htmlUrl || payload.html_url), state.latestUrl);
        }
        state.downloadUrl = text(payload && payload.installerUrl, "");
        state.macUrl = text(payload && payload.macUrl, "");
        var trust = payload && payload.trust ? payload.trust : {};
        state.hashStatus = text(trust.hashStatus || (payload && payload.hashStatus), "missing");
        state.signatureStatus = text(trust.signatureStatus || (payload && payload.signatureStatus), "missing");
        state.verificationStatus = text(trust.verificationStatus, "not-verified");
        state.trusted = trust.trusted === true && state.verificationStatus === "verified";
        state.message = state.versionRelation === "older"
          ? "The public release feed is older than this installed build. Downgrade links are hidden."
          : text(payload && payload.message, "Release feed checked.");
        state.statusText = payload && payload.status === "live"
          ? state.versionRelation === "older" ? "Feed behind" : state.updateAvailable ? "Update available" : "Up to date"
          : "Check failed";
        state.statusTone = payload && payload.status === "live" ? (state.updateAvailable || state.versionRelation === "older" ? "warn" : "good") : "danger";
        redraw();
      }, function (error) {
        state.busy = false;
        state.statusText = error.message || "Check failed";
        state.statusTone = "danger";
        state.message = state.statusText;
        state.checked = true;
        state.versionComparisonKnown = false;
        state.versionRelation = "unknown";
        state.downloadAllowed = false;
        state.verificationStatus = "not-verified";
        state.trusted = false;
        redraw();
      });
    }

    addListener(cleanups, container, "click", function (event) {
      var target = event.target && event.target.closest ? event.target.closest("[data-action]") : null;
      if (target && target.getAttribute("data-action") === "check-release") {
        checkLatestRelease();
      }
    });

    addListener(cleanups, container, "change", function (event) {
      var select = event.target;
      if (select && select.name === "releaseChannel") {
        state.channel = normalizeReleaseChannel(select.value);
        saveSettings(env, {
          releaseChannel: state.channel,
          updateChannel: state.channel
        });
        redraw();
      } else if (select && select.name === "updateNotifications") {
        saveSettings(env, {
          updateNotifications: select.checked ? "1" : "0"
        });
        redraw();
      }
    });

    redraw();
    return {
      refresh: function () {
        redraw();
        return Promise.resolve();
      },
      destroy: function () {
        runCleanups(cleanups);
        patchStableDom(container, "");
      }
    };
  }

  function copyTextToClipboard(value) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      return navigator.clipboard.writeText(value);
    }

    return Promise.reject(new Error("Clipboard unavailable"));
  }

  var portableDashboardSettingKeys = [
    "profileId", "themeSchemaVersion", "themeId", "accentMode", "customAccentColor", "themeVariant",
    "animationIntensity", "dashboardOpacity", "performanceBudget", "gameModeAutoTune", "gameModeAutoFace",
    "themeReadability", "textSize", "releaseChannel", "sectionOrder", "hiddenSections", "layoutOrder", "pinnedWidgets", "hiddenWidgets", "cardSizes",
    "modeLayouts", "modeLayoutSchemaVersion", "marketplacePack"
  ];

  function portableDashboardSettings(raw) {
    var source = raw == null ? {} : raw;
    var result = {};
    if (typeof source !== "object" || Array.isArray(source)) {
      throw new Error("Backup dashboard settings must be an object.");
    }

    portableDashboardSettingKeys.forEach(function (key) {
      var value;
      var serialized;
      var parsed;
      if (!Object.prototype.hasOwnProperty.call(source, key)) {
        return;
      }

      value = source[key];
      if (value == null || typeof value === "object") {
        throw new Error("Backup dashboard setting " + key + " is invalid.");
      }

      if (key === "gameModeAutoTune") {
        serialized = value === true || String(value) === "1" || String(value).toLowerCase() === "true" ? "1" : "0";
      } else {
        serialized = String(value);
      }
      if (serialized.length > 32768) {
        throw new Error("Backup dashboard setting " + key + " is too large.");
      }

      if ((key === "animationIntensity" || key === "dashboardOpacity") && !Number.isFinite(Number(serialized))) {
        throw new Error("Backup dashboard setting " + key + " must be numeric.");
      }

      if (key === "cardSizes" || key === "modeLayouts") {
        try {
          parsed = JSON.parse(serialized || "{}");
        } catch (error) {
          throw new Error("Backup dashboard setting " + key + " must contain valid JSON.");
        }
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          throw new Error("Backup dashboard setting " + key + " must contain a JSON object.");
        }
      }
      result[key] = serialized;
    });
    return result;
  }

  function buildPortableDashboardSettings(raw) {
    var settings = portableDashboardSettings(raw);
    return Object.assign({}, settings, {
      animationIntensity: Number(settings.animationIntensity || 25),
      dashboardOpacity: Number(settings.dashboardOpacity || 100),
      gameModeAutoTune: settings.gameModeAutoTune !== "0"
    });
  }

  function readPortableDashboardSettings(backup) {
    if (!backup || typeof backup !== "object" || Array.isArray(backup)) {
      throw new Error("Backup must be a JSON object.");
    }
    if (backup.dashboard == null) {
      return {};
    }
    var settings = portableDashboardSettings(backup.dashboard);
    if (!Object.prototype.hasOwnProperty.call(settings, "modeLayoutSchemaVersion")
        && ["layoutOrder", "pinnedWidgets", "hiddenWidgets", "cardSizes", "modeLayouts"].some(function (key) {
          return Object.prototype.hasOwnProperty.call(settings, key);
        })) {
      settings.modeLayoutSchemaVersion = "1";
    }
    return settings;
  }

  // Up to three games from the play log, most recent first, each with one line on when and
  // how long. A tap opens the game's own panel when it has one, Gaming otherwise.
  function homeRecentGames(log, api, now) {
    var games = log && log.games ? log.games : {};
    var day = 24 * 60 * 60 * 1000;
    var midnight = function (ms) {
      var date = new Date(ms);
      return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
    };
    return Object.keys(games).map(function (key) {
      return { key: key, stats: api.summary(log, key, now) };
    }).filter(function (entry) {
      return entry.stats && entry.stats.name && entry.stats.lastPlayed > 0 && entry.stats.totalMs >= 60000;
    }).sort(function (a, b) {
      return b.stats.lastPlayed - a.stats.lastPlayed;
    }).slice(0, 3).map(function (entry) {
      var stats = entry.stats;
      var daysAgo = Math.max(0, Math.round((midnight(now) - midnight(stats.lastPlayed)) / day));
      var when = stats.sessionMs > 0 ? "Playing now"
        : stats.todayMs >= 60000 ? api.formatDuration(stats.todayMs) + " today"
        : daysAgo === 0 ? "Played today"
        : daysAgo === 1 ? "Played yesterday"
        : daysAgo < 14 ? "Played " + daysAgo + " days ago"
        : "Played " + Math.round(daysAgo / 7) + " weeks ago";
      var total = stats.totalMs > stats.todayMs || stats.sessionMs > 0 ? api.formatDuration(stats.totalMs) + " in total" : "";
      return {
        key: entry.key,
        name: stats.name,
        line: total ? when + " · " + total : when,
        destination: entry.key === "wow-forever" ? "wow-forever" : "game-mode",
        cover: typeof api.coverMarkup === "function" ? api.coverMarkup(entry.key, stats.name) : ""
      };
    });
  }

  function mountAuxoraHomeWidget(widget, container, env) {
    var cleanups = [];
    var longPressTimer = 0;
    var longPress = null;
    var downPointers = new Set();
    // Keep stationary finger jitter below the shared 7px scroll-intent threshold.
    var longPressTolerancePx = 6;
    var state = {
      scenes: null,
      system: null,
      network: null,
      calendar: null,
      chains: null,
      executingChainId: "",
      loading: true,
      message: "Loading your quick look"
    };
    // Recently played games, read from the play log at most twice a minute.
    var played = { at: 0, games: [] };

    function value(value, suffix) {
      if (value == null || value === "") { return "--"; }
      var parsed = Number(value);
      return Number.isFinite(parsed) ? Math.round(parsed) + (suffix || "") : "--";
    }

    // gauge is how far round its ring a reading sits, 0 to 100, or null for a card without a ring.
    // The ring only shows where the Home layout has room for it; elsewhere the card is unchanged.
    function homeCard(label, reading, detail, destination, action, gauge) {
      var ring = gauge === undefined ? "" : ' data-home-gauge style="--home-gauge:' + (gauge == null || !Number.isFinite(Number(gauge)) ? 0 : Math.round(Math.min(100, Math.max(0, Number(gauge))))) + '"';
      return '<button type="button" class="metric-card inline-card auxora-home-link" data-home-open="' + destination + '"' + (gauge === undefined ? "" : ' data-home-card="' + escapeHtml(label.toLowerCase()) + '"') + '>' +
        '<span class="metric-label">' + escapeHtml(label) + '</span>' +
        (gauge === undefined
          ? '<span class="metric-value">' + escapeHtml(reading) + '</span>'
          : '<span class="auxora-home-gauge auxora-ring"' + ring + '><span class="metric-value">' + escapeHtml(reading) + '</span></span>') +
        '<span class="router-inline-copy">' + escapeHtml(detail) + '</span>' +
        '<span class="auxora-home-link__action">' + escapeHtml(action) + '</span></button>';
    }

    function reading(raw) {
      return raw == null || raw === "" || !Number.isFinite(Number(raw)) ? null : Number(raw);
    }

    function activeScene() {
      return state.scenes && state.scenes.activeScene ? state.scenes.activeScene : {};
    }

    function setupReason() {
      var reason = text(state.scenes && state.scenes.lastActivationReason, "").toLowerCase();
      if (reason.indexOf("automatic") !== -1) {
        return "Chosen automatically";
      }
      if (reason.indexOf("manual") !== -1 || reason.indexOf("remembered") !== -1 || reason.indexOf("everyday") !== -1) {
        return "Chosen by you";
      }
      return "Your everyday Profile";
    }

    function recentGames() {
      var now = Date.now();
      if (now - played.at < 30000) {
        return played.games;
      }
      played.at = now;
      played.games = [];
      try {
        var api = window.AuxoraPlayLog;
        // The tests that run this function on its own have no play log and no helper.
        if (api && typeof api.load === "function" && window.localStorage && typeof homeRecentGames === "function") {
          played.games = homeRecentGames(api.load(window.localStorage), api, now);
        }
      } catch (error) {
        played.games = [];
      }
      return played.games;
    }

    function networkProbeKind() {
      var source = text(state.network && state.network.healthTargetSource, "").toLowerCase();
      if (source === "gateway") {
        return { healthy: "home network is working", warning: "home network is responding slowly" };
      }
      if (source === "dns") {
        return { healthy: "internet connection is working", warning: "internet connection is responding slowly" };
      }
      if (source === "configured") {
        return { healthy: "network check passed", warning: "network check is slow" };
      }
      if (source === "fallback") {
        return { healthy: "internet connection is working", warning: "internet connection is slow" };
      }
      return { healthy: "network is working", warning: "network is slow" };
    }

    function briefing() {
      var parts = [];
      var entries = state.calendar && Array.isArray(state.calendar.entries) ? state.calendar.entries : [];
      var chains = state.chains && Array.isArray(state.chains.chains) ? state.chains.chains : [];
      var cpu = state.system && state.system.cpu != null ? Number(state.system.cpu) : NaN;
      var ping = state.network && state.network.ping != null ? Number(state.network.ping) : NaN;
      var networkProbe = networkProbeKind();
      if (entries.length) {
        parts.push(entries.length + (entries.length === 1 ? " upcoming event" : " upcoming events"));
      }
      if (Number.isFinite(ping)) {
        parts.push(ping > 80 ? networkProbe.warning : networkProbe.healthy);
      }
      if (Number.isFinite(cpu)) {
        parts.push(cpu > 90 ? "PC is working very hard" : "PC is running normally");
      }
      return parts.length ? parts.join(" · ") : state.loading ? "Loading your overview" : "Live readings are unavailable. Open a card to check its connection.";
    }

    function redraw() {
      var scene = activeScene();
      var entries = state.calendar && Array.isArray(state.calendar.entries) ? state.calendar.entries : [];
      var chains = state.chains && Array.isArray(state.chains.chains) ? state.chains.chains : [];
      var networkProbe = networkProbeKind();
      var calendarReading = entries.length ? text(entries[0].title, "Event") : !state.calendar ? "Waiting for data" : state.calendar.configured === false ? "Not connected" : !state.calendar.sampledAt ? "Waiting for data" : "Nothing planned";
      var calendarDetail = entries.length ? text(entries[0].time, text(entries[0].detail, "Upcoming")) : state.calendar && state.calendar.configured === false ? "Add a calendar to see events" : "Your upcoming schedule";
      var calendarInUse = entries.length > 0 || Boolean(state.calendar && state.calendar.configured);
      var now = new Date();
      var games = recentGames();
      var temperature = state.system && state.system.cpuTemp != null && Number(state.system.cpuTemp) > 0 ? " · " + value(state.system.cpuTemp, "°C") : "";
      patchStableDom(container, productShell(
        "Quick Look",
        "Good " + (now.getHours() < 12 ? "morning" : now.getHours() < 18 ? "afternoon" : "evening"),
        briefing(),
        text(scene.name, state.loading ? "Loading" : "Work"),
        state.loading ? "warn" : "good",
        '<div class="auxora-glance-hero">' +
          '<div class="auxora-glance-now"><div class="auxora-glance-clock">' + escapeHtml(now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })) + '</div>' +
          '<div class="auxora-glance-date">' + escapeHtml(now.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })) + '</div></div>' +
          '<div class="auxora-glance-profile"><span>Profile</span><strong>' + escapeHtml(text(scene.name, "Work")) + '</strong><small>' + escapeHtml(setupReason()) + '</small></div>' +
        '</div>' +
        '<div class="auxora-home-main">' +
        '<div class="inline-grid inline-grid--3">' +
          homeCard("CPU", value(state.system && state.system.cpu, "%"), "Memory Used " + value(state.system && state.system.ram, "%") + temperature, "system", "View performance", reading(state.system && state.system.cpu)) +
          // The network ring fills with delay: 150 ms or more is a full ring.
          homeCard("Network", state.network && state.network.ping != null ? value(state.network.ping, " ms") : "--", state.network && state.network.name ? "Response time · " + state.network.name : "Response time", "network", "Open Network", reading(state.network && state.network.ping) == null ? null : Math.min(100, reading(state.network.ping) / 1.5)) +
          // Calendar is optional. Until one is connected the third card is the graphics card, which
          // matters more beside a game than a reminder to set up a calendar.
          (calendarInUse
            ? homeCard("Next event", calendarReading, calendarDetail, "calendar", "Open Calendar")
            : homeCard("GPU", value(state.system && state.system.gpu, "%"), state.system && state.system.gpuTemp != null && Number(state.system.gpuTemp) > 0 ? "Graphics · " + value(state.system.gpuTemp, "°C") : "Graphics", "system", "View graphics", reading(state.system && state.system.gpu))) +
        '</div>' +
        (games.length ? '<section class="auxora-home-played" data-ui-key="home-played" aria-label="Recently played"><div class="auxora-home-played__title">Recently played</div><div class="auxora-home-played__list">' + games.map(function (game) {
          return '<button type="button" class="auxora-home-game" data-ui-key="home-game-' + escapeHtml(game.key) + '" data-home-open="' + escapeHtml(game.destination) + '">' + (game.cover || "") + '<strong>' + escapeHtml(game.name) + '</strong><span class="auxora-home-game__line">' + escapeHtml(game.line) + '</span></button>';
        }).join("") + '</div></section>' : '') +
        (state.message && !state.loading && state.message !== "Loading your quick look" ? '<p class="auxora-home-feedback" role="status">' + escapeHtml(state.message) + '</p>' : '') +
        (chains.length ? '<details class="list-card inline-card auxora-glance-chains" data-ui-key="home-setups"><summary>One-tap setups</summary><p class="router-inline-copy">Apply a Profile and Windows settings together.</p><div class="inline-actions">' + chains.map(function (chain) {
          return '<button class="inline-button" type="button" data-action-chain="' + escapeHtml(chain.id) + '"' + (state.executingChainId ? ' disabled' : '') + '><strong>' + escapeHtml(state.executingChainId === chain.id ? "Applying " + chain.name : chain.name) + '</strong><small>' + escapeHtml(chain.description) + '</small></button>';
        }).join("") + '</div></details>' : '') +
        '</div>'
      ));
    }

    function refresh() {
      return Promise.all([
        requestJson(buildBridgeUrl(env, "/api/scenes"), {}, 6000),
        requestJson(buildBridgeUrl(env, "/api/system"), {}, 6000),
        requestJson(buildBridgeUrl(env, "/api/network"), {}, 6000),
        requestJson(buildBridgeUrl(env, "/api/calendar"), {}, 6000).catch(function () { return {}; }),
        requestJson(buildBridgeUrl(env, "/api/action-chains"), {}, 6000).catch(function () { return {}; })
      ]).then(function (payloads) {
        state.scenes = payloads[0];
        state.system = payloads[1];
        state.network = payloads[2];
        state.calendar = payloads[3];
        state.chains = payloads[4];
        state.loading = false;
        redraw();
      }, function (error) {
        state.loading = false;
        state.message = error.message || "Glance data is unavailable";
        redraw();
      });
    }

    addListener(cleanups, container, "click", function (event) {
      var target = event.target && event.target.closest ? event.target.closest("[data-home-open]") : null;
      var chain = event.target && event.target.closest ? event.target.closest("[data-action-chain]") : null;
      if (target && typeof env.selectWidget === "function") {
        env.selectWidget(target.getAttribute("data-home-open"), true);
      } else if (chain && !state.executingChainId) {
        state.executingChainId = chain.getAttribute("data-action-chain");
        state.message = "Applying setup";
        redraw();
        requestJson(buildBridgeUrl(env, "/api/action-chains/execute"), {
          method: "POST", body: { chainId: state.executingChainId }
        }, 9000).then(function (payload) {
          state.message = text(payload.message, "Action chain complete");
          if (payload.scene && payload.scene.activeScene && typeof env.applySceneSnapshot === "function") {
            env.applySceneSnapshot(payload.scene);
          }
        }).catch(function (error) {
          state.message = error.message || "Action chain failed";
        }).finally(function () {
          state.executingChainId = "";
          redraw();
          refresh();
        });
      }
    });

    function cancelLongPress() {
      window.clearTimeout(longPressTimer);
      longPressTimer = 0;
      longPress = null;
    }

    function cancelGesture() {
      cancelLongPress();
      downPointers.clear();
    }

    function cancelPointerHold(event) {
      if (longPress && event.pointerId === longPress.pointerId) {
        cancelLongPress();
      }
    }

    function endPointer(event) {
      downPointers.delete(event.pointerId);
      cancelPointerHold(event);
    }

    function isSinglePrimaryContact(event) {
      return event.button === 0 && event.isPrimary !== false
        && ((event.pointerType !== "mouse" && event.pointerType !== "pen") || event.buttons === 1);
    }

    function cancelRelatedScroll(event) {
      var target = event.target;
      if (longPress && target && (container.contains(target) || (target.contains && target.contains(container)))) {
        cancelLongPress();
      }
    }

    // Observe the whole document so another finger, or release outside Home,
    // cannot leave a hold armed. Do not capture pointers or suppress scrolling.
    addListener(cleanups, document, "pointerdown", function (event) {
      downPointers.add(event.pointerId);
      if (downPointers.size > 1 || !isSinglePrimaryContact(event)) {
        cancelLongPress();
      }
    }, { capture: true, passive: true });
    addListener(cleanups, container, "pointerdown", function (event) {
      if (downPointers.size !== 1 || !isSinglePrimaryContact(event)
          || (event.target && event.target.closest && event.target.closest("button,a,input,select,textarea,summary,[role='button'],[contenteditable]"))) {
        return;
      }
      cancelLongPress();
      var scrollPositions = [];
      for (var node = container; node; node = node.parentElement) {
        scrollPositions.push({ node: node, top: node.scrollTop, left: node.scrollLeft });
      }
      longPress = { pointerId: event.pointerId, pointerType: event.pointerType, x: event.clientX, y: event.clientY };
      longPressTimer = window.setTimeout(function () {
        cancelLongPress();
        var scrolled = scrollPositions.some(function (position) {
          return position.node.scrollTop !== position.top || position.node.scrollLeft !== position.left;
        });
        if (container.isConnected && !document.hidden && !container.closest("[inert]")
            && !scrolled && typeof env.selectWidget === "function") {
          env.selectWidget("layout-editor", true);
        }
      }, 700);
    }, { passive: true });
    addListener(cleanups, document, "pointermove", function (event) {
      if (!longPress || event.pointerId !== longPress.pointerId) {
        return;
      }
      // Chorded mouse/pen buttons report pointermove, not another pointerdown.
      if ((longPress.pointerType === "mouse" || longPress.pointerType === "pen") && event.buttons !== 1) {
        if (event.buttons === 0) {
          downPointers.delete(event.pointerId);
        }
        cancelLongPress();
        return;
      }
      var deltaX = event.clientX - longPress.x;
      var deltaY = event.clientY - longPress.y;
      if (deltaX * deltaX + deltaY * deltaY > longPressTolerancePx * longPressTolerancePx) {
        cancelLongPress();
      }
    }, { capture: true, passive: true });
    ["pointerup", "pointercancel"].forEach(function (type) {
      addListener(cleanups, document, type, endPointer, { capture: true, passive: true });
    });
    // Losing capture cancels the gesture, but the contact can still be down.
    addListener(cleanups, document, "lostpointercapture", cancelPointerHold, { capture: true, passive: true });
    ["scroll", "wheel"].forEach(function (type) {
      addListener(cleanups, document, type, cancelRelatedScroll, { capture: true, passive: true });
    });
    addListener(cleanups, window, "blur", cancelGesture);
    addListener(cleanups, document, "visibilitychange", function () {
      if (document.hidden) {
        cancelGesture();
      }
    });

    redraw();
    refresh();
    return {
      refresh: refresh,
      destroy: function () {
        cancelGesture();
        runCleanups(cleanups);
        patchStableDom(container, "");
      }
    };
  }

  function mountScenesWidget(widget, container, env) {
    var cleanups = [];
    var state = { payload: null, displays: [], busy: false, confirmDeleteId: "", message: "Loading Profiles", tone: "warn" };
    var deleteConfirmationTimer = 0;

    function sceneWidgetIds(scene) {
      var ids = Array.isArray(scene && scene.widgets) ? scene.widgets : [];
      try {
        var layouts = JSON.parse(settingValue(env, "modeLayouts", "{}") || "{}");
        var override = layouts && layouts[scene.id] && layouts[scene.id].layoutOrder;
        if (typeof override === "string" && override.trim()) {
          ids = override.split(",").map(function (id) { return id.trim(); }).filter(Boolean);
        }
      } catch (error) {
        // Ignore damaged local layout data and retain the native Mode layout.
      }
      return ids;
    }

    function friendlySurfaceNames(scene) {
      var catalog = typeof env.getSurfaceCatalog === "function" ? env.getSurfaceCatalog() : [];
      var titles = {};
      catalog.forEach(function (surface) { titles[surface.id] = surface.title; });
      return sceneWidgetIds(scene).slice(0, 5).map(function (id) { return titles[id] || "Unavailable panel"; });
    }

    function friendlyChoice(value, kind) {
      var choices = kind === "density"
        ? { compact: "Compact spacing", comfortable: "Comfortable spacing", spacious: "Spacious spacing" }
        : { balanced: "Balanced performance", battery: "Quiet performance", game: "Gaming performance", max: "Maximum performance" };
      return choices[value] || "Custom";
    }

    function redraw() {
      var profiles = state.payload && Array.isArray(state.payload.profiles) ? state.payload.profiles.filter(function (scene) {
        return scene && scene.id !== "scene-night" && scene.themeVariant !== "night";
      }) : [];
      var activeId = text(state.payload && state.payload.activeSceneId, "scene-work");
      var assignments = state.payload && Array.isArray(state.payload.displayAssignments) ? state.payload.displayAssignments : [];
      patchStableDom(container, productShell(
        "Adaptive experience",
        "Profiles",
        "Change Auxora's layout, energy, controls, and priorities in one tap.",
        state.message,
        state.tone,
        '<div class="product-profile-grid auxora-scene-grid">' + profiles.map(function (scene) {
          var active = scene.id === activeId;
          var customEditor = scene.isBuiltIn ? "" :
            '<form class="inline-form product-mode-editor" data-scene-edit="' + escapeHtml(scene.id) + '">' +
              '<div class="inline-form-grid inline-form-grid--2">' +
                '<label class="inline-field"><span>Profile name</span><input class="inline-input" name="name" maxlength="40" value="' + escapeHtml(scene.name) + '" aria-label="Profile name for ' + escapeHtml(scene.name) + '"></label>' +
                '<label class="inline-field"><span>Theme</span><select class="inline-select" name="themeId" aria-label="Theme for ' + escapeHtml(scene.name) + '">' + productThemes(env).map(function (theme) { return '<option value="' + escapeHtml(theme.id) + '"' + (scene.themeId === theme.id ? " selected" : "") + '>' + escapeHtml(theme.name) + '</option>'; }).join("") + '</select></label>' +
                '<label class="inline-field"><span>Spacing</span><select class="inline-select" name="density" aria-label="Spacing for ' + escapeHtml(scene.name) + '"><option value="compact"' + (scene.density === "compact" ? " selected" : "") + '>Compact</option><option value="comfortable"' + (scene.density === "comfortable" ? " selected" : "") + '>Comfortable</option><option value="spacious"' + (scene.density === "spacious" ? " selected" : "") + '>Spacious</option></select></label>' +
                '<label class="inline-field"><span>Performance</span><select class="inline-select" name="performanceBudget" aria-label="Performance for ' + escapeHtml(scene.name) + '"><option value="balanced"' + (scene.performanceBudget === "balanced" ? " selected" : "") + '>Balanced</option><option value="battery"' + (scene.performanceBudget === "battery" ? " selected" : "") + '>Quiet</option><option value="game"' + (scene.performanceBudget === "game" ? " selected" : "") + '>Gaming</option><option value="max"' + (scene.performanceBudget === "max" ? " selected" : "") + '>Maximum</option></select></label>' +
              '</div>' +
              '<label class="inline-field product-range-field"><span>Motion ' + escapeHtml(String(scene.animationIntensity == null ? 25 : scene.animationIntensity)) + '%</span><input class="inline-range" type="range" min="0" max="100" name="animationIntensity" value="' + escapeHtml(String(scene.animationIntensity == null ? 25 : scene.animationIntensity)) + '" aria-label="Motion for ' + escapeHtml(scene.name) + '"></label>' +
              '<div class="inline-actions"><button class="inline-button is-primary" type="submit"' + (state.busy ? " disabled" : "") + '>Save Profile</button><button class="inline-button" type="button" data-scene-delete="' + escapeHtml(scene.id) + '" aria-label="' + escapeHtml(state.confirmDeleteId === scene.id ? "Confirm delete " + scene.name + " Profile" : "Delete " + scene.name + " Profile") + '"' + (state.busy ? " disabled" : "") + '>' + (state.confirmDeleteId === scene.id ? "Confirm delete" : "Delete Profile") + '</button></div>' +
            '</form>';
          return '<article class="product-card' + (active ? " is-selected" : "") + '" data-scene-card="' + escapeHtml(scene.id) + '">' +
            '<span class="product-card__topline">' + (scene.isBuiltIn ? "Built in" : "Custom") + '</span>' +
            '<strong>' + escapeHtml(scene.name) + (active ? ' <span class="auxora-scene-active">Active</span>' : '') + '</strong>' +
            '<span class="product-card__meta">' + escapeHtml(friendlySurfaceNames(scene).join(" · ")) + '</span>' +
            '<div class="auxora-scene-stats"><span>' + escapeHtml(friendlyChoice(scene.density, "density")) + '</span><span>' + escapeHtml(String(scene.animationIntensity == null ? 25 : scene.animationIntensity)) + '% motion</span><span>' + escapeHtml(friendlyChoice(scene.performanceBudget, "performance")) + '</span></div>' +
            '<div class="inline-actions"><button class="inline-button" type="button" data-scene-duplicate="' + escapeHtml(scene.id) + '" aria-label="' + escapeHtml("Duplicate " + scene.name + " Profile") + '"' + (state.busy ? " disabled" : "") + '>Duplicate</button></div>' +
            customEditor +
          '</article>';
        }).join("") + '</div>' +
        (state.displays.length ? '<article class="list-card inline-card"><div class="inline-card-header"><div><div class="metric-label">Display assignments</div><div class="router-inline-copy">Choose the Profile each companion display should use, or leave it unassigned.</div></div></div><div class="inline-form-grid inline-form-grid--2">' + state.displays.map(function (display) {
          var assignment = assignments.filter(function (item) { return item.displayId === display.id; })[0];
          return '<label class="inline-field"><span>' + escapeHtml(display.label) + '</span><select class="inline-select" data-mode-display-id="' + escapeHtml(display.id) + '"><option value="">Not assigned</option>' + profiles.map(function (scene) {
            return '<option value="' + escapeHtml(scene.id) + '"' + (assignment && assignment.sceneId === scene.id ? " selected" : "") + '>' + escapeHtml(scene.name) + '</option>';
          }).join("") + '</select></label>';
        }).join("") + '</div></article>' : '') +
        '<p class="inline-copy">Pick a Profile in the header to use it for what you are doing now. Auxora remembers it: for the game that is running, or as your everyday Profile when none is.</p>'
      ));
      initXnSlider(container);
    }

    function refresh() {
      return Promise.all([
        requestJson(buildBridgeUrl(env, "/api/scenes"), {}, 6000),
        requestJson(buildBridgeUrl(env, "/api/display/diagnostics"), {}, 6000).catch(function () { return {}; })
      ]).then(function (payloads) {
        state.payload = payloads[0];
        state.displays = Array.isArray(payloads[1].displays) ? payloads[1].displays : [];
        state.message = text(payloads[0].message, "Profiles ready");
        state.tone = "good";
        redraw();
      }, function (error) {
        state.message = error.message || "Profiles unavailable";
        state.tone = "danger";
        redraw();
      });
    }

    addListener(cleanups, container, "click", function (event) {
      var duplicate = event.target && event.target.closest ? event.target.closest("[data-scene-duplicate]") : null;
      var deleteButton = event.target && event.target.closest ? event.target.closest("[data-scene-delete]") : null;
      var operation;
      var synchronizeScene = false;
      if (state.busy) { return; }
      if (duplicate) {
        state.busy = true;
        synchronizeScene = true;
        operation = requestJson(buildBridgeUrl(env, "/api/scenes/duplicate"), {
          method: "POST", body: { sceneId: duplicate.getAttribute("data-scene-duplicate") }
        }, 7000);
      } else if (deleteButton) {
        var deleteId = deleteButton.getAttribute("data-scene-delete") || "";
        if (state.confirmDeleteId !== deleteId) {
          state.confirmDeleteId = deleteId;
          window.clearTimeout(deleteConfirmationTimer);
          deleteConfirmationTimer = window.setTimeout(function () {
            state.confirmDeleteId = "";
            redraw();
          }, 8000);
          redraw();
          return;
        }
        state.busy = true;
        state.confirmDeleteId = "";
        window.clearTimeout(deleteConfirmationTimer);
        synchronizeScene = true;
        operation = requestJson(buildBridgeUrl(env, "/api/scenes/delete"), {
          method: "POST", body: { sceneId: deleteId }
        }, 7000);
      }
      if (operation) {
        redraw();
        Promise.resolve(operation).then(function (payload) {
          if (synchronizeScene && payload && payload.activeSceneId && typeof env.applySceneSnapshot === "function") {
            env.applySceneSnapshot(payload, true);
          }
          return payload;
        }).then(function (payload) {
          state.payload = payload;
          state.message = text(payload.message, "Profile updated");
          state.tone = "good";
        }, function (error) {
          state.message = error.message || "Profile update failed";
          state.tone = "danger";
        }).finally(function () {
          state.busy = false;
          redraw();
        });
      }
    });

    addListener(cleanups, container, "submit", function (event) {
      var form = event.target && event.target.closest ? event.target.closest("form[data-scene-edit]") : null;
      var scene;
      var formData;
      var updated;
      if (!form) {
        return;
      }
      event.preventDefault();
      if (state.busy) {
        return;
      }
      scene = state.payload && Array.isArray(state.payload.profiles) ? state.payload.profiles.filter(function (candidate) {
        return candidate && candidate.id === form.getAttribute("data-scene-edit") && candidate.isBuiltIn === false;
      })[0] : null;
      if (!scene) {
        state.message = "Custom Profile is no longer available";
        state.tone = "danger";
        redraw();
        return;
      }
      formData = new FormData(form);
      updated = Object.assign({}, scene, {
        name: String(formData.get("name") || ""),
        themeId: String(formData.get("themeId") || "focus"),
        density: String(formData.get("density") || "comfortable"),
        animationIntensity: Number(formData.get("animationIntensity") || 0),
        performanceBudget: String(formData.get("performanceBudget") || "balanced"),
        widgets: sceneWidgetIds(scene)
      });
      var presentationChanged = updated.themeId !== scene.themeId || updated.density !== scene.density
        || updated.animationIntensity !== Number(scene.animationIntensity) || updated.performanceBudget !== scene.performanceBudget;
      state.busy = true;
      requestJson(buildBridgeUrl(env, "/api/scenes"), {
        method: "POST", body: { scene: updated }
      }, 7000).then(function (payload) {
        if (payload && payload.activeSceneId === scene.id && typeof env.applySceneSnapshot === "function") {
          // Evaluation may already hold this receipt. Explicitly apply settings
          // changed by this save even when its active-profile snapshot is equal.
          env.applySceneSnapshot(payload, !presentationChanged);
        }
        return payload;
      }).then(function (payload) {
        state.payload = payload;
        state.message = "Custom Profile saved";
        state.tone = "good";
      }, function (error) {
        state.message = error.message || "Custom Profile could not be saved";
        state.tone = "danger";
      }).finally(function () {
        state.busy = false;
        redraw();
      });
    });

    addListener(cleanups, container, "change", function (event) {
      var target = event.target;
      if (!target || !target.hasAttribute("data-mode-display-id")) {
        return;
      }
      state.busy = true;
      requestJson(buildBridgeUrl(env, "/api/scenes/displays"), {
        method: "POST", body: { displayId: target.getAttribute("data-mode-display-id"), sceneId: target.value }
      }, 7000).then(function (payload) {
        state.payload = payload;
        state.message = "Display assignment saved";
        state.tone = "good";
      }, function (error) {
        state.message = error.message || "Display assignment failed";
        state.tone = "danger";
      }).finally(function () { state.busy = false; redraw(); });
    });

    redraw();
    refresh();
    return { refresh: refresh, destroy: function () { window.clearTimeout(deleteConfirmationTimer); runCleanups(cleanups); patchStableDom(container, ""); } };
  }

  function monitorInputLabel(value) {
    var input = Number(value);
    var names = {
      1: "VGA 1",
      2: "VGA 2",
      3: "DVI 1",
      4: "DVI 2",
      5: "Composite 1",
      6: "Composite 2",
      7: "S-Video 1",
      8: "S-Video 2",
      9: "TV tuner 1",
      10: "TV tuner 2",
      11: "TV tuner 3",
      12: "Component 1",
      13: "Component 2",
      14: "Component 3",
      15: "DisplayPort 1",
      16: "DisplayPort 2",
      17: "HDMI 1",
      18: "HDMI 2",
      27: "USB-C"
    };
    return names[input] || "Input " + input;
  }

  function mountDisplayControlsWidget(widget, container, env) {
    var cleanups = [];
    var state = { payload: null, busy: false, confirmPowerIndex: -1, message: "Checking monitor controls", tone: "warn", pendingPaused: false, failed: false };
    var destroyed = false;
    var retryTimer = 0;
    var pendingChecks = 0;
    var pendingDeadline = Date.now() + 15000;
    var activeRequest = null;
    var requestController = null;
    var pendingFocus = null;

    function isPending(payload) {
      return payload && payload.status === "pending";
    }

    function clearRetry() {
      window.clearTimeout(retryTimer);
      retryTimer = 0;
    }

    function publishControlStatus(payload, fallbackMessage) {
      var displays = payload && Array.isArray(payload.displays) ? payload.displays : [];
      var status = isPending(payload) ? (state.pendingPaused ? "Still checking" : "Checking") : payload && payload.supported ? "Ready" : displays.length ? "Limited" : "Unavailable";
      var tone = isPending(payload) ? "warn" : status === "Ready" ? "good" : status === "Limited" ? "warn" : "muted";
      if (typeof env.publishStatus === "function") {
        env.publishStatus(status, tone, text(payload && payload.message, fallbackMessage || "Monitor controls checked"));
      }
    }

    function redraw() {
      if (destroyed) {
        return;
      }
      var checking = !!activeRequest || state.payload === null || isPending(state.payload);
      var unavailable = !checking && (state.failed || (state.payload && state.payload.status === "unavailable"));
      var displays = !checking && state.payload && Array.isArray(state.payload.displays) ? state.payload.displays : [];
      var retryButton = '<button class="inline-button" type="button" data-monitor-retry' + (activeRequest ? ' disabled' : '') + '>Try again</button>';
      var active = container.ownerDocument && container.ownerDocument.activeElement;
      var ownsFocus = active && container.contains(active);
      var focusedControl = ownsFocus && (active.hasAttribute("data-monitor-control") || active.hasAttribute("data-monitor-power"));
      var moveFocus = ownsFocus && ((checking && focusedControl) || active.hasAttribute("data-monitor-retry") || active.hasAttribute("data-monitor-status"));
      if (checking && focusedControl) {
        pendingFocus = {
          control: active.getAttribute("data-monitor-control"),
          index: active.getAttribute("data-monitor-index"),
          power: active.getAttribute("data-monitor-power")
        };
      }
      patchStableDom(container, productShell(
        "Monitor control",
        "Display Controls",
        "Control only non-primary companion displays through Windows DDC/CI. The Windows primary display is excluded.",
        state.message,
        state.tone,
        unavailable ? '<div class="inline-empty" role="status" aria-live="polite" tabindex="-1" data-monitor-status><strong>Companion controls unavailable</strong><span>' + escapeHtml(state.message) + '</span>' + retryButton + '</div>' : checking ? '<div class="inline-empty" role="status" aria-live="polite" tabindex="-1" data-monitor-status><strong>' + (state.busy ? 'Applying monitor change' : state.pendingPaused ? 'Still checking companion controls' : 'Checking companion controls') + '</strong><span>' + (state.busy ? 'Please wait while the companion monitor applies this change.' : state.pendingPaused ? 'Detection is still running. Automatic checks have paused; try again when you are ready.' : 'Reading DDC/CI capabilities from non-primary displays. The Windows primary display is excluded.') + '</span>' + (state.pendingPaused && !activeRequest ? retryButton : '') + '</div>' : displays.length ? '<div class="inline-list">' + displays.map(function (display) {
          return '<article class="list-card inline-card"><div class="inline-card-header"><div><div class="metric-label">Display ' + escapeHtml(String(display.index + 1)) + '</div><h3 class="inline-title">' + escapeHtml(display.name) + '</h3></div>' + statusPill(display.brightnessSupported || display.contrastSupported ? "DDC/CI" : "Limited", display.brightnessSupported || display.contrastSupported ? "good" : "warn") + '</div>' +
            '<div class="inline-form-grid inline-form-grid--2">' +
              (display.brightnessSupported ? '<label class="inline-field product-range-field"><span>Brightness ' + escapeHtml(String(display.brightness)) + '%</span><input class="inline-range" type="range" min="0" max="100" value="' + escapeHtml(String(display.brightness)) + '" aria-label="Brightness for ' + escapeHtml(display.name) + '" data-monitor-control="brightness" data-monitor-index="' + display.index + '"></label>' : '') +
              (display.contrastSupported ? '<label class="inline-field product-range-field"><span>Contrast ' + escapeHtml(String(display.contrast)) + '%</span><input class="inline-range" type="range" min="0" max="100" value="' + escapeHtml(String(display.contrast)) + '" aria-label="Contrast for ' + escapeHtml(display.name) + '" data-monitor-control="contrast" data-monitor-index="' + display.index + '"></label>' : '') +
            '</div>' +
            '<div class="inline-actions">' +
              (display.inputSupported ? '<label class="inline-field"><span>Input source: ' + escapeHtml(monitorInputLabel(display.inputSource)) + '</span><input class="inline-input" type="number" min="1" max="31" value="' + escapeHtml(String(display.inputSource)) + '" aria-label="Input source code for ' + escapeHtml(display.name) + '; current source ' + escapeHtml(monitorInputLabel(display.inputSource)) + '" data-monitor-control="input" data-monitor-index="' + display.index + '"></label>' : '') +
              (display.powerSupported ? '<button class="inline-button" type="button" aria-label="' + (state.confirmPowerIndex === display.index ? "Confirm turning off " : "Turn off ") + escapeHtml(display.name) + '" data-monitor-power="' + display.index + '">' + (state.confirmPowerIndex === display.index ? "Confirm display off" : "Turn display off") + '</button>' : '') +
            '</div></article>';
        }).join("") + '</div>' : '<div class="inline-empty" tabindex="-1" data-monitor-status><strong>No companion DDC/CI controls found</strong><span>The Windows primary display is excluded. Enable DDC/CI in the companion monitor menu if it is supported.</span></div>'
      ));
      initXnSlider(container);
      if (moveFocus) {
        var focusTarget = !checking && pendingFocus ? Array.prototype.filter.call(container.querySelectorAll("[data-monitor-control], [data-monitor-power]"), function (control) {
          return control.getAttribute("data-monitor-control") === pendingFocus.control
            && control.getAttribute("data-monitor-index") === pendingFocus.index
            && control.getAttribute("data-monitor-power") === pendingFocus.power;
        })[0] : null;
        focusTarget = focusTarget || container.querySelector("[data-monitor-retry], [data-monitor-status], [data-monitor-control], [data-monitor-power]");
        if (focusTarget && focusTarget !== container.ownerDocument.activeElement) {
          focusTarget.focus({ preventScroll: true });
        }
      }
      if (!checking) {
        pendingFocus = null;
      }
    }

    function schedulePendingRetry() {
      if (destroyed || !isPending(state.payload) || state.pendingPaused || retryTimer) {
        return;
      }
      if (Date.now() >= pendingDeadline || pendingChecks >= 15) {
        state.pendingPaused = true;
        state.message = "Still checking monitor controls";
        publishControlStatus(state.payload, state.message);
        redraw();
        return;
      }
      retryTimer = window.setTimeout(function () {
        retryTimer = 0;
        pendingChecks += 1;
        refresh();
      }, Math.min(1000, pendingDeadline - Date.now()));
    }

    function applyPayload(payload, successMessage) {
      state.payload = payload;
      state.failed = false;
      state.message = isPending(payload) ? "Checking monitor controls" : text(successMessage, text(payload.message, "Monitor controls checked"));
      state.tone = payload.supported && !isPending(payload) ? "good" : "warn";
      publishControlStatus(payload, state.message);
    }

    function finishRequest() {
      activeRequest = null;
      requestController = null;
      if (destroyed) {
        return;
      }
      state.busy = false;
      schedulePendingRetry();
      redraw();
    }

    function refresh(manualRetry) {
      if (destroyed) {
        return Promise.resolve();
      }
      if (activeRequest) {
        return activeRequest;
      }
      if (manualRetry === true || (state.payload !== null && !isPending(state.payload))) {
        pendingChecks = 0;
        pendingDeadline = Date.now() + 15000;
        state.pendingPaused = false;
      } else if (state.pendingPaused) {
        return Promise.resolve();
      }
      clearRetry();
      state.message = "Checking monitor controls";
      state.tone = "warn";
      publishControlStatus({ status: "pending" }, state.message);
      requestController = new AbortController();
      activeRequest = requestJson(buildBridgeUrl(env, "/api/displays/controls"), { signal: requestController.signal }, 8000).then(function (payload) {
        if (!destroyed) {
          applyPayload(payload);
        }
      }, function (error) {
        if (destroyed) {
          return;
        }
        state.payload = { status: "unavailable", supported: false, displays: [] };
        state.failed = true;
        state.message = error.message || "Monitor controls unavailable";
        state.tone = "danger";
        if (typeof env.publishStatus === "function") {
          env.publishStatus("Unavailable", "danger", state.message);
        }
      }).finally(finishRequest);
      redraw();
      return activeRequest;
    }

    function setControl(index, control, value) {
      if (destroyed || activeRequest || isPending(state.payload)) {
        return;
      }
      clearRetry();
      pendingChecks = 0;
      pendingDeadline = Date.now() + 15000;
      state.pendingPaused = false;
      state.busy = true;
      state.message = "Applying monitor change";
      state.tone = "warn";
      if (typeof env.publishStatus === "function") {
        env.publishStatus("Updating", "warn", state.message);
      }
      requestController = new AbortController();
      activeRequest = requestJson(buildBridgeUrl(env, "/api/displays/controls"), {
        signal: requestController.signal,
        method: "POST", body: { displayIndex: Number(index), control: control, value: Number(value) }
      }, 8000).then(function (payload) {
        if (!destroyed) {
          applyPayload(payload, control + " updated");
        }
      }, function (error) {
        if (destroyed) {
          return;
        }
        state.message = error.message || "Monitor update failed";
        state.tone = "danger";
        if (typeof env.publishStatus === "function") {
          env.publishStatus("Degraded", "warn", state.message);
        }
      }).finally(function () {
        state.confirmPowerIndex = -1;
        finishRequest();
      });
      redraw();
      return activeRequest;
    }

    addListener(cleanups, container, "change", function (event) {
      var target = event.target;
      if (target && target.hasAttribute("data-monitor-control")) {
        setControl(target.getAttribute("data-monitor-index"), target.getAttribute("data-monitor-control"), target.value);
      }
    });
    addListener(cleanups, container, "click", function (event) {
      var retry = event.target && event.target.closest ? event.target.closest("[data-monitor-retry]") : null;
      if (retry) {
        refresh(true);
        return;
      }
      var target = event.target && event.target.closest ? event.target.closest("[data-monitor-power]") : null;
      var index;
      if (!target) {
        return;
      }
      index = Number(target.getAttribute("data-monitor-power"));
      if (state.confirmPowerIndex !== index) {
        state.confirmPowerIndex = index;
        state.message = "Tap again to turn this display off";
        state.tone = "warn";
        redraw();
        return;
      }
      setControl(index, "power", 0);
    });

    redraw();
    refresh();
    return { refresh: refresh, destroy: function () {
      destroyed = true;
      clearRetry();
      if (requestController) {
        requestController.abort();
      }
      runCleanups(cleanups);
      patchStableDom(container, "");
    } };
  }

  function mountInstallerWidget(widget, container, env) {
    var cleanups = [];
    var confirmTimer = 0;
    var confirmations = {
      repair: "Repair may briefly interrupt the local Auxora service.",
      "safe-mode": "Safe Mode restarts Auxora and interrupts the current display.",
      quit: "Quit closes Auxora and leaves the companion display blank until it is reopened."
    };
    var state = {
      statusText: "Checking",
      statusDetail: "Checking recovery actions",
      statusTone: "warn",
      busy: false,
      actions: [],
      pendingAction: ""
    };

    function redraw() {
      if (typeof env.publishStatus === "function") {
        env.publishStatus(state.statusText, state.statusTone, state.statusDetail);
      }
      patchStableDom(container, productShell(
        "Recovery tools",
        "Recovery",
        "Use these actions when the dashboard or installed app needs help. Unavailable actions stay disabled until Auxora is fully installed.",
        state.statusText,
        state.statusTone,
        '<div class="router-inline-copy" role="status">' + escapeHtml(state.statusDetail) + '</div><div class="inline-list inline-list--recovery">' + (state.actions.length ? state.actions.map(function (action) {
          var pending = state.pendingAction === action.id;
          return '<div class="inline-list-item"><div><strong>' + escapeHtml(action.label) + '</strong><div class="inline-list-copy">' + escapeHtml(action.message) + '</div></div>' +
            (pending ? '<div class="recovery-confirm" role="alert"><span>' + escapeHtml(confirmations[action.id]) + '</span><button class="inline-button is-primary" type="button" data-recovery-confirm="' + escapeHtml(action.id) + '">Confirm ' + escapeHtml(action.label) + '</button><button class="inline-button" type="button" data-recovery-cancel>Cancel</button></div>' : '<button class="inline-button" type="button" data-recovery-action="' + escapeHtml(action.id) + '"' + ((!action.available || state.busy) ? " disabled" : "") + ' aria-label="' + escapeHtml(action.label) + '">' + escapeHtml(action.label) + '</button>') + '</div>';
        }).join("") : '<div class="inline-empty"><strong>Recovery actions are loading</strong><span>Auxora is checking which recovery actions are available in this run.</span></div>') + '</div>'
      ));
    }

    function refresh() {
      return requestJson(buildBridgeUrl(env, "/api/recovery"), {}, 7000).then(function (payload) {
        state.actions = Array.isArray(payload.actions) ? payload.actions : [];
        state.statusText = payload && payload.status === "ready" ? "Ready" : "Waiting for display";
        state.statusDetail = text(payload.message, "Recovery actions checked");
        state.statusTone = payload && payload.status === "ready" ? "good" : "warn";
      }, function (error) {
        state.actions = [];
        state.statusText = "Unavailable";
        state.statusDetail = error.message || "Recovery actions unavailable";
        state.statusTone = "danger";
      }).finally(redraw);
    }

    addListener(cleanups, container, "click", function (event) {
      var target = event.target && event.target.closest ? event.target.closest("[data-recovery-action]") : null;
      var confirm = event.target && event.target.closest ? event.target.closest("[data-recovery-confirm]") : null;
      var cancel = event.target && event.target.closest ? event.target.closest("[data-recovery-cancel]") : null;
      var action;
      if (cancel) {
        window.clearTimeout(confirmTimer);
        state.pendingAction = "";
        redraw();
        return;
      }
      if (!target && !confirm) {
        return;
      }

      action = confirm ? confirm.getAttribute("data-recovery-confirm") : target.getAttribute("data-recovery-action");
      if (action === "retry") {
        state.statusText = "Retrying dashboard";
        state.statusDetail = "Reloading this dashboard window.";
        state.statusTone = "warn";
        redraw();
        window.location.reload();
        return;
      }

      if (confirmations[action] && !confirm) {
        window.clearTimeout(confirmTimer);
        state.pendingAction = action;
        state.statusText = "Confirmation required";
        state.statusDetail = confirmations[action];
        state.statusTone = "warn";
        redraw();
        var confirmButton = container.querySelector("[data-recovery-confirm='" + action + "']");
        if (confirmButton) { confirmButton.focus(); }
        confirmTimer = window.setTimeout(function () {
          state.pendingAction = "";
          state.statusText = "Confirmation expired";
          state.statusDetail = "Choose the recovery action again if you still want to run it.";
          redraw();
        }, 10000);
        return;
      }

      window.clearTimeout(confirmTimer);
      state.pendingAction = "";
      state.busy = true;
      state.statusText = "Starting " + text(target && target.textContent, action).trim();
      state.statusDetail = "Auxora is starting the selected recovery action.";
      state.statusTone = "warn";
      redraw();
      requestJson(buildBridgeUrl(env, "/api/recovery/action"), {
        method: "POST",
        body: { action: action }
      }, 8000).then(function (payload) {
        state.statusText = payload.ok ? "Started" : "Needs attention";
        state.statusDetail = text(payload.message, "Recovery action started");
        state.statusTone = payload.ok ? "good" : "warn";
      }, function (error) {
        state.statusText = "Failed";
        state.statusDetail = error.message || "Recovery action failed";
        state.statusTone = "danger";
      }).finally(function () {
        state.busy = false;
        redraw();
      });
    });

    addListener(cleanups, container, "keydown", function (event) {
      if (event.key === "Escape" && state.pendingAction) {
        event.preventDefault();
        window.clearTimeout(confirmTimer);
        state.pendingAction = "";
        state.statusText = "Action cancelled";
        state.statusDetail = "No recovery action was started.";
        redraw();
      }
    });

    redraw();
    refresh();
    return {
      refresh: refresh,
      destroy: function () {
        window.clearTimeout(confirmTimer);
        runCleanups(cleanups);
        patchStableDom(container, "");
      }
    };
  }

  function mountPrivacyWidget(widget, container, env) {
    var cleanups = [];
    var state = {
      statusText: "Local-only",
      statusTone: "good",
      confirmReset: false,
      diagnosticEvents: [],
      diagnosticsBusy: false,
      foregroundTrackingEnabled: Boolean(env.bridgeConfig && env.bridgeConfig.dashboard && env.bridgeConfig.dashboard.foregroundAppTrackingEnabled),
      mediaMetadataVisible: Boolean(env.bridgeConfig && env.bridgeConfig.dashboard && env.bridgeConfig.dashboard.mediaMetadataVisible),
      audioSessionLabelsVisible: Boolean(env.bridgeConfig && env.bridgeConfig.dashboard && env.bridgeConfig.dashboard.audioSessionLabelsVisible)
    };
    var statusGeneration = 0;

    function setStatus(statusText, statusTone) {
      statusGeneration += 1;
      state.statusText = statusText;
      state.statusTone = statusTone;
      return statusGeneration;
    }

    function setStatusIfCurrent(generation, statusText, statusTone) {
      if (statusGeneration === generation) {
        state.statusText = statusText;
        state.statusTone = statusTone;
      }
    }

    function redraw() {
      var settings = typeof env.getSettings === "function" ? env.getSettings() : {};
      patchStableDom(container, productShell(
        "Trust and portability",
        "Privacy",
        "Review what stays local, then safely export or import dashboard-only preferences without exposing credentials.",
        state.statusText,
        state.statusTone,
        '<div class="inline-grid inline-grid--3 product-privacy-metrics">' +
          '<article class="list-card inline-card product-privacy-metric"><div class="metric-label">Settings</div><div class="product-privacy-metric__state"><strong>Saved on this PC</strong>' + statusPill("Local", "good") + '</div><div class="router-inline-copy">Theme, layout, and panel preferences</div></article>' +
          '<article class="list-card inline-card product-privacy-metric"><div class="metric-label">Device controls</div><div class="product-privacy-metric__state"><strong>Stay on this PC</strong>' + statusPill("Local", "good") + '</div><div class="router-inline-copy">System, network, and audio controls</div></article>' +
          '<article class="list-card inline-card product-privacy-metric"><div class="metric-label">Internet use</div><div class="product-privacy-metric__state"><strong>Only when enabled</strong>' + statusPill("Optional", "muted") + '</div><div class="router-inline-copy">Weather, updates, and connections you add</div></article>' +
        '</div>' +
        '<div class="product-privacy-overview"><strong>Private by default</strong><span>Auxora keeps settings and device controls on this PC. It uses the internet only for features you turn on.</span></div>' +
        '<details class="product-privacy-disclosure" data-ui-key="privacy-disclosure" data-preserve-open>' +
          '<summary>What Auxora stores</summary>' +
          '<div class="product-privacy-details__body">' +
            '<div class="product-privacy-list">' +
              '<div><strong>Stays on this PC</strong><span>Dashboard preferences, panel connections, layout, streaming target, and recovery state.</span></div>' +
              '<div><strong>Requires permission</strong><span>Weather access, calendar feeds, Hue pairing, and optional connections you enable.</span></div>' +
              '<div><strong>Foreground-app tracking is ' + (state.foregroundTrackingEnabled ? "on" : "off") + '</strong><span>When on, Auxora observes the active app executable path and stores its display name, path, source, and last-opened time locally. Up to 24 recent entries are retained until you turn this off or reset app data. Nothing is uploaded.</span></div>' +
              '<div><strong>Media details are ' + (state.mediaMetadataVisible ? "visible" : "private") + '</strong><span>When visible, Audio & Media can show the local media app, title, artist, album, and artwork. Off shows generic playback state and controls.</span></div>' +
              '<div><strong>Audio app labels are ' + (state.audioSessionLabelsVisible ? "visible" : "private") + '</strong><span>When visible, the mixer can show local application names and process details. Off keeps generic application labels while volume controls continue to work.</span></div>' +
              '<div><strong>Independent software</strong><span>This app is not an official CORSAIR product and is not endorsed by integration providers unless a written agreement says otherwise.</span></div>' +
            '</div>' +
          '</div>' +
        '</details>' +
        '<div class="metric-label product-privacy-permissions-label">Optional permissions — off by default</div>' +
        '<div class="product-privacy-permissions">' +
          '<label class="inline-field inline-field--checkbox"><input type="checkbox" data-foreground-tracking' + (state.foregroundTrackingEnabled ? " checked" : "") + (state.diagnosticsBusy ? " disabled" : "") + '> <span>Build Recent Apps from the app I am using</span></label>' +
          '<label class="inline-field inline-field--checkbox"><input type="checkbox" data-media-metadata' + (state.mediaMetadataVisible ? " checked" : "") + (state.diagnosticsBusy ? " disabled" : "") + '> <span>Show media titles and artwork on this display (off by default)</span></label>' +
          '<label class="inline-field inline-field--checkbox"><input type="checkbox" data-audio-session-labels' + (state.audioSessionLabelsVisible ? " checked" : "") + (state.diagnosticsBusy ? " disabled" : "") + '> <span>Show application names in the audio mixer (off by default)</span></label>' +
        '</div>' +
        '<div class="product-privacy-tools">' +
          '<details class="product-privacy-details" data-ui-key="privacy-diagnostics" data-preserve-open>' +
            '<summary><span><strong>Diagnostic events</strong><small>Sanitized local events; no clipboard text, passwords, or local paths.</small></span></summary>' +
            '<div class="product-privacy-details__body">' +
              '<div class="inline-card-header"><div class="metric-label">Recent diagnostic events</div><button class="inline-button" type="button" data-action="refresh-diagnostics"' + (state.diagnosticsBusy ? ' aria-disabled="true"' : "") + '>Refresh</button></div>' +
              '<div class="inline-list">' + (state.diagnosticEvents.length ? state.diagnosticEvents.map(function (entry) {
                return '<div class="inline-list-item"><div class="inline-list-copy">' + escapeHtml(entry) + '</div></div>';
              }).join("") : '<div class="inline-empty"><strong>No diagnostics loaded</strong><span>Refresh to read the latest sanitized local events.</span></div>') + '</div>' +
            '</div>' +
          '</details>' +
          '<details class="product-privacy-details" data-ui-key="privacy-reset" data-preserve-open' + (state.confirmReset ? " open" : "") + '>' +
            '<summary><span><strong>Backup, restore, and reset</strong><small>Copy portable settings, restore a backup, or reset this installation.</small></span></summary>' +
            '<div class="product-privacy-details__body">' +
              '<div class="inline-actions">' +
                '<button class="inline-button is-primary" type="button" data-action="export-backup">Copy Auxora backup</button>' +
                '<button class="inline-button" type="button" data-action="restore-backup">Restore Auxora backup</button>' +
                '<button class="inline-button" type="button" data-action="reset-settings">Reset local settings</button>' +
                '<button class="inline-button" type="button" data-action="reset-all-local-data">' + (state.confirmReset ? "Confirm reset" : "Reset all app data") + '</button>' +
                '<a class="inline-button" href="/support.html" target="_blank" rel="noreferrer">Support</a>' +
              '</div>' +
              '<label class="inline-field"><span>Restore presentation and Profiles</span><textarea class="inline-input" data-ui-key="privacy-settings-import" data-settings-import rows="4" placeholder="Paste an Auxora backup. Passwords, private connections, app paths, display identifiers, and logs are never included."></textarea></label>' +
              '<div><div class="metric-label">Current portable settings</div><div class="product-code-preview">' + escapeHtml(JSON.stringify(settings, null, 2).slice(0, 520)) + '</div></div>' +
            '</div>' +
          '</details>' +
        '</div>' +
        '<p class="inline-copy product-privacy-feedback" data-ui-key="privacy-feedback" role="status" aria-live="polite">' + escapeHtml(state.statusText) + '</p>'
      ));
    }

    function refreshDiagnostics() {
      var generation;
      state.diagnosticsBusy = true;
      generation = setStatus("Loading diagnostics", "warn");
      redraw();
      return requestJson(buildBridgeUrl(env, "/api/support/bundle"), {}, 8000).then(function (payload) {
        state.diagnosticEvents = Array.isArray(payload.log) ? payload.log.slice(-6).reverse() : [];
        setStatusIfCurrent(generation, "Diagnostics refreshed", "good");
      }, function (error) {
        setStatusIfCurrent(generation, error.message || "Diagnostics unavailable", "danger");
      }).finally(function () {
        state.diagnosticsBusy = false;
        redraw();
      });
    }

    addListener(cleanups, container, "click", function (event) {
      var target = event.target && event.target.closest ? event.target.closest("[data-action]") : null;
      var settings;
      var generation;
      if (!target) {
        return;
      }

      if (target.getAttribute("data-action") === "export-backup") {
        generation = setStatus("Preparing backup", "warn");
        redraw();
        requestJson(buildBridgeUrl(env, "/api/config/backup"), {}, 7000).then(function (backup) {
          var localSettings = typeof env.getSettings === "function" ? env.getSettings() : {};
          backup.dashboard = Object.assign({}, backup.dashboard || {}, buildPortableDashboardSettings(localSettings));
          return copyTextToClipboard(JSON.stringify(backup, null, 2));
        }).then(function () {
          setStatusIfCurrent(generation, "Auxora backup copied", "good");
          redraw();
        }, function (error) {
          setStatusIfCurrent(generation, error.message || "Copy failed", "danger");
          redraw();
        });
      } else if (target.getAttribute("data-action") === "restore-backup") {
        var localDashboardSettings;
        try {
          settings = JSON.parse(container.querySelector("[data-settings-import]").value || "");
          localDashboardSettings = readPortableDashboardSettings(settings);
        } catch (error) {
          setStatus("Backup JSON is invalid", "danger");
          redraw();
          return;
        }
        generation = setStatus("Restoring backup", "warn");
        redraw();
        requestJson(buildBridgeUrl(env, "/api/config/backup"), { method: "POST", body: settings }, 9000).then(function () {
          if (Object.keys(localDashboardSettings).length) {
            saveSettings(env, localDashboardSettings);
          }
          setStatusIfCurrent(generation, "Auxora backup restored", "good");
          if (typeof env.handleSetupUpdate === "function") {
            return env.handleSetupUpdate("local-settings");
          }
        }, function (error) {
          setStatusIfCurrent(generation, error.message || "Restore failed", "danger");
        }).finally(redraw);
      } else if (target.getAttribute("data-action") === "refresh-diagnostics") {
        if (state.diagnosticsBusy) {
          return;
        }
        refreshDiagnostics();
      } else if (target.getAttribute("data-action") === "reset-settings" && typeof env.resetSettings === "function") {
        env.resetSettings();
        setStatus("Settings reset", "warn");
        state.confirmReset = false;
        redraw();
      } else if (target.getAttribute("data-action") === "reset-all-local-data" && typeof env.resetAllLocalData === "function") {
        if (!state.confirmReset) {
          state.confirmReset = true;
          setStatus("Tap again", "warn");
          redraw();
          return;
        }

        generation = setStatus("Resetting app data", "warn");
        redraw();
        env.resetAllLocalData().then(function () {
          setStatusIfCurrent(generation, "App data reset", "warn");
          state.confirmReset = false;
          redraw();
        }, function (error) {
          setStatusIfCurrent(generation, error.message || "Reset failed", "danger");
          state.confirmReset = false;
          redraw();
        });
      }
    });

    addListener(cleanups, container, "change", function (event) {
      var target = event.target;
      var field;
      var startingStatus;
      var enabledStatus;
      var disabledStatus;
      var payload = {};
      if (!target) {
        return;
      }

      if (target.hasAttribute("data-foreground-tracking")) {
        field = "foregroundAppTrackingEnabled";
        startingStatus = target.checked ? "Enabling foreground tracking" : "Disabling and clearing recent history";
        enabledStatus = "Foreground tracking enabled";
        disabledStatus = "Foreground tracking off; recent history cleared";
      } else if (target.hasAttribute("data-media-metadata")) {
        field = "mediaMetadataVisible";
        startingStatus = target.checked ? "Showing media details" : "Hiding media details";
        enabledStatus = "Media details visible";
        disabledStatus = "Media details private";
      } else if (target.hasAttribute("data-audio-session-labels")) {
        field = "audioSessionLabelsVisible";
        startingStatus = target.checked ? "Showing audio app labels" : "Hiding audio app labels";
        enabledStatus = "Audio app labels visible";
        disabledStatus = "Audio app labels private";
      } else {
        return;
      }

      state.diagnosticsBusy = true;
      var generation = setStatus(startingStatus, "warn");
      payload[field] = Boolean(target.checked);
      redraw();
      requestJson(buildBridgeUrl(env, "/api/config/dashboard"), {
        method: "POST",
        body: payload
      }, 8000).then(function (payload) {
        var dashboard = payload && payload.dashboard ? payload.dashboard : {};
        state.foregroundTrackingEnabled = Boolean(dashboard.foregroundAppTrackingEnabled);
        state.mediaMetadataVisible = Boolean(dashboard.mediaMetadataVisible);
        state.audioSessionLabelsVisible = Boolean(dashboard.audioSessionLabelsVisible);
        if (env.bridgeConfig && env.bridgeConfig.dashboard) {
          env.bridgeConfig.dashboard.foregroundAppTrackingEnabled = state.foregroundTrackingEnabled;
          env.bridgeConfig.dashboard.mediaMetadataVisible = state.mediaMetadataVisible;
          env.bridgeConfig.dashboard.audioSessionLabelsVisible = state.audioSessionLabelsVisible;
        }
        setStatusIfCurrent(generation, Boolean(dashboard[field]) ? enabledStatus : disabledStatus, Boolean(dashboard[field]) ? "warn" : "good");
      }, function (error) {
        setStatusIfCurrent(generation, error.message || "Privacy setting failed", "danger");
      }).finally(function () {
        state.diagnosticsBusy = false;
        redraw();
      });
    });

    redraw();
    refreshDiagnostics();
    return {
      refresh: function () {
        redraw();
        return Promise.resolve();
      },
      destroy: function () {
        runCleanups(cleanups);
        patchStableDom(container, "");
      }
    };
  }


  if (typeof runtime.registerHelpers === "function") {
    runtime.registerHelpers({ homeRecentGames: homeRecentGames });
  }
  runtime.registerRenderer("home", mountAuxoraHomeWidget);
  runtime.registerRenderer("scenes", mountScenesWidget);
  runtime.registerRenderer("display-controls", mountDisplayControlsWidget);
  runtime.registerRenderer("theme-studio", mountThemeStudioWidget);
  runtime.registerRenderer("layout-editor", mountLayoutEditorWidget);
  runtime.registerRenderer("updates", mountUpdatesWidget);
  runtime.registerRenderer("installer", mountInstallerWidget);
  runtime.registerRenderer("privacy", mountPrivacyWidget);
}());
