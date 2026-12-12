(function () {
  var navigation = window.AuxoraNavigation;
  var params = new URLSearchParams(window.location.search);
  var sameOriginLocalBridge = window.location.protocol === "http:"
    && /^(127\.0\.0\.1|localhost)$/i.test(window.location.hostname)
    ? window.location.origin
    : "";
  var bridgeOrigin = params.get("bridge") || sameOriginLocalBridge || "http://127.0.0.1:8976";
  var widgetBase = params.get("widgetBase") || bridgeOrigin;
  var perfMode = params.get("perf") === "1";
  var assetRevision = params.get("v") || "";
  var onboardingVersion = 1;
  var showAdvanced = params.get("advanced") === "1";
  var stageWidth = 2560;
  var stageHeight = 720;
  var widgetStorageKey = "xeneon-dashboard-widget";
  var lastPrimaryWidgetStorageKey = "xeneon-dashboard-last-widget";
  var primaryDestinationStorageKey = "auxora-dashboard-destination";
  var destinationPanelsStorageKey = "auxora-dashboard-panels-v1";
  var nowStripModeStorageKey = "auxora-now-strip-mode";
  var settingsStorageKey = "xeneon-dashboard-settings";
  var pickerNode = null;
  var settingsCategoriesNode = null;
  var inlineViewerNode = null;
  var loadingNode = null;
  var settingsNode = null;
  var emptyNode = null;
  var retryNode = null;
  var diagnosticsInlineNode = null;
  var settingsToggleNode = null;
  var touchLockToggleNode = null;
  var touchUnlockNode = null;
  var touchLockScrimNode = null;
  var launcherDockNode = null;
  var nowStripNode = null;
  var touchFeedbackNode = null;
  var primaryNavNode = null;
  var quickDrawerNode = null;
  var quickToggleNode = null;
  var quickDrawerOpener = null;
  var quickControls = null;
  var modeActivationPending = false;
  var pendingSettingsWidgetId = "";
  var pendingSettingsRenderTimerId = 0;
  var settingsRenderInProgress = false;
  var requestedSetupSection = "";
  var widgetErrorNode = null;
  var widgetErrorGeneration = 0;
  var primaryDestination = "home";
  var destinationPanels = {};
  var surfaceStatuses = {};
  var inlineWidgetController = null;
  var activeInlineWidgetId = "";
  var lastBridgeSnapshotKey = "";
  var currentWidgetId = "";
  var gameActivity = null;
  var gameFacePreviousWidgetId = "";
  var gameFaceLastProcessId = 0;
  var gameFaceLastStartedAt = 0;
  var gameFaceLastActiveId = "";
  var gameFaceAutoOpenedGameId = "";
  var gameFaceSuppressedGameId = "";
  var gameFaceOpenedWidgetId = "";
  var pendingGameFaceAutoOpenId = "";
  var pendingGameFaceTimerId = 0;
  var dashboardInteractionActive = false;
  var dashboardInteractionTimerId = 0;
  var widgets = [];
  var dashboardSettings = {};
  var storedSettings = {};
  var hadExplicitStoredThemeSelection = false;
  var initialScenePresentationApplied = false;
  var ambientCanvasPalette = [];
  var bridgeReachable = null;
  var bridgeCapabilities = {
    system: true,
    network: true,
    launchers: false,
    quickActions: false,
    shortcuts: false,
    audio: false,
    calendar: false,
    media: false,
    clipboard: false,
    weather: true,
    hue: false,
    unifi: true,
    frigate: true,
    gameActivity: false
  };
  var bridgeConfig = {
    weather: {
      configured: false,
      city: "",
      units: "metric"
    },
    calendar: {
      configured: false,
      icsUrlConfigured: false,
      icsHost: ""
    },
    launchers: {
      configured: false,
      count: 0
    },
    hue: {
      bridgeIp: "",
      configured: false,
      linked: false
    },
    unifi: {
      configured: false,
      linked: false,
      host: "",
      site: "default"
    },
    frigate: {
      configured: false,
      baseUrl: "",
      camera: "",
      endpoint: "/api/frigate",
      configEndpoint: "/api/config/frigate"
    },
    dashboard: {
      onboardingCompleted: false,
      onboardingCompletedAt: "",
      onboardingVersion: onboardingVersion,
      launcherReviewRequired: true,
      autoApplyLauncherSuggestions: false,
      foregroundAppTrackingEnabled: false,
      preferredDisplayId: "",
      preferredDisplayDeviceName: "",
      themeId: "focus",
      accentMode: "preset",
      customAccentColor: "",
      themeVariant: "auto",
      animationIntensity: 25,
      dashboardOpacity: 100,
      performanceBudget: "balanced",
      gameModeAutoTune: true,
      themeReadability: "normal",
      releaseChannel: "stable"
    },
    scenes: {
      activeSceneId: "scene-work",
      automationEnabled: true,
      profiles: []
    }
  };
  var bridgeApp = { name: "Auxora", version: "" };
  var bridgeSetup = createBootSetupSummary();
  var settingsDrawerOpen = false;
  var touchFeedbackTimerId = 0;
  var updateAvailabilityChecked = false;
  var recoveryAvailabilityChecked = false;
  var lastSceneEvaluationAt = 0;
  var lastSceneEvaluationGame = "";
  var lastSceneMediaPlaying = false;
  var nowStripTimerId = 0;
  var nowStripMode = "auto";
  var nowStripRenderSignature = "";
  var launcherDockTimerId = 0;
  var launcherDockEntries = [];
  var launcherDockSnapshotKey = "";
  var launcherDockRenderKey = "";
  var launcherDockLaunchingId = "";
  var launcherDockExpanded = false;
  var defaultSettings = {
    dashboardOpacity: "100",
    profileId: "command",
    themeSchemaVersion: "2",
    themeId: "focus",
    accentMode: "preset",
    customAccentColor: "",
    themeVariant: "auto",
    animationIntensity: "25",
    accentColor: "",
    touchLockMode: "0",
    sectionOrder: "[]",
    hiddenSections: "[]",
    layoutOrder: "",
    pinnedWidgets: "",
    hiddenWidgets: "",
    cardSizes: "{}",
    modeLayouts: "{}",
    modeLayoutSchemaVersion: "2",
    gameModeProfile: "custom",
    gameModeGame: "",
    gameModeThemeId: "",
    gameModeAccent: "",
    gameModeSecondary: "",
    gameModeMood: "",
    performanceBudget: "balanced",
    gameModeAutoTune: "1",
    gameModeAutoFace: "1",
    themeReadability: "normal",
    textSize: "normal",
    releaseChannel: "stable",
    updateChannel: "stable",
    updateNotifications: "0",
    city: "",
    units: "metric",
    unifiNetworkEndpoint: ""
  };
  var settingSchemas = {
    weather: {
      title: "Weather",
      copy: "Optional city and units for the weather widget.",
      fields: [
        {
          key: "city",
          label: "City",
          placeholder: "City or ZIP",
          help: "Sent to the bridge weather endpoint."
        },
        {
          key: "units",
          label: "Units",
          type: "select",
          options: [
            { value: "metric", label: "Metric (C)" },
            { value: "imperial", label: "Imperial (F)" }
          ],
          help: "Matches the bridge weather units."
        }
      ]
    },
    "unifi-network": {
      title: "UniFi Network",
      copy: "Folded into Network Monitor with local UniFi linking.",
      fields: []
    }
  };
  var localProductWidgetIds = ["game-mode", "wow-forever", "tmog"];
  var surfaceContracts = {
    home: { destination: "home", category: "Home", defaultStatus: "Available" },
    scenes: { destination: "scenes", category: "Profiles", defaultStatus: "Available" },
    setup: { destination: "settings", category: "Setup", defaultStatus: "Checking", alwaysVisible: true },
    "theme-studio": { destination: "settings", category: "Personalization", defaultStatus: "Available", alwaysVisible: true },
    updates: { destination: "settings", category: "Maintenance", defaultStatus: "Not checked", alwaysVisible: true },
    "layout-editor": { destination: "settings", category: "Personalization", defaultStatus: "Available", alwaysVisible: true },
    privacy: { destination: "settings", category: "Privacy", defaultStatus: "Available", alwaysVisible: true },
    installer: { destination: "settings", category: "Recovery", defaultStatus: "Checking", alwaysVisible: true },
    "game-mode": { destination: "library", category: "Gaming", defaultStatus: "Available" },
    "wow-forever": { destination: "library", category: "Gaming", defaultStatus: "Local journal" },
    system: { destination: "library", category: "System", defaultStatus: "Checking" },
    tmog: { destination: "library", category: "System", defaultStatus: "Available" },
    network: { destination: "library", category: "System", defaultStatus: "Checking" },
    audio: { destination: "library", category: "Media", defaultStatus: "Checking" },
    "quick-actions": { destination: "library", category: "Productivity", defaultStatus: "Checking" },
    shortcuts: { destination: "library", category: "System", defaultStatus: "Checking" },
    "display-controls": { destination: "library", category: "System", defaultStatus: "Available" },
    clipboard: { destination: "library", category: "Productivity", defaultStatus: "Unavailable" },
    weather: { destination: "library", category: "Productivity", defaultStatus: "Optional" },
    calendar: { destination: "library", category: "Productivity", defaultStatus: "Optional" },
    hue: { destination: "library", category: "Smart Home", defaultStatus: "Optional" },
    frigate: { destination: "library", category: "Smart Home", defaultStatus: "Setup" }
  };

  function createSetupItem(label, state, required, nextStep) {
    return { label: label, state: state, required: required, nextStep: nextStep };
  }

  function createBootSetupSummary() {
    return {
      hydrated: false,
      essentialsReady: false,
      onboardingCompleted: false,
      onboardingCompletedAt: "",
      onboardingVersion: onboardingVersion,
      needsAttention: false,
      items: {
        bridge: createSetupItem("Local service", "Checking", true, "Checking the local Auxora service."),
        system: createSetupItem("System Monitor", "Checking", true, "Waiting for Auxora."),
        network: createSetupItem("Network Monitor", "Checking", true, "Waiting for Auxora."),
        launchers: createSetupItem("Recent apps", "Checking", false, "Waiting for Auxora."),
        "quick-actions": createSetupItem("Quick Actions", "Checking", false, "Waiting for Auxora."),
        shortcuts: createSetupItem("System Shortcuts", "Checking", false, "Waiting for Auxora."),
        audio: createSetupItem("Audio & Media", "Checking", false, "Waiting for Auxora."),
        clipboard: createSetupItem("Clipboard History", "Checking", false, "Waiting for Auxora."),
        weather: createSetupItem("Weather", "Optional", false, "Add an OpenWeather key if you want the Weather widget."),
        calendar: createSetupItem("Calendar", "Optional", false, "Add an ICS feed if you want the Calendar widget."),
        hue: createSetupItem("Philips Hue", "Optional", false, "Link your Hue Bridge only if you want local lighting controls."),
        frigate: createSetupItem("Camera Detection", "Optional", false, "Add a local Frigate address only if you want object-detection events.")
      }
    };
  }

  function createOfflineSetupSummary() {
    return {
      hydrated: true,
      essentialsReady: false,
      onboardingCompleted: Boolean(bridgeConfig.dashboard && bridgeConfig.dashboard.onboardingCompleted),
      onboardingCompletedAt: bridgeConfig.dashboard && bridgeConfig.dashboard.onboardingCompletedAt ? bridgeConfig.dashboard.onboardingCompletedAt : "",
      onboardingVersion: bridgeConfig.dashboard && bridgeConfig.dashboard.onboardingVersion ? bridgeConfig.dashboard.onboardingVersion : onboardingVersion,
      needsAttention: true,
      items: {
        bridge: createSetupItem("Local service", "Needs Setup", true, "Start Auxora to load live controls."),
        display: createSetupItem("Auxora display", "Needs Setup", true, "Start Auxora to choose a companion touch display."),
        system: createSetupItem("System Monitor", "Needs Setup", true, "System information depends on the local Auxora service."),
        network: createSetupItem("Network Monitor", "Needs Setup", true, "Network information depends on the local Auxora service."),
        launchers: createSetupItem("Recent apps", "Needs Setup", false, "App launching depends on the local bridge."),
        "quick-actions": createSetupItem("Quick Actions", "Needs Setup", false, "Quick actions depend on the local bridge."),
        shortcuts: createSetupItem("System Shortcuts", "Needs Setup", false, "System shortcuts depend on the local bridge."),
        audio: createSetupItem("Audio & Media", "Needs Setup", false, "Audio and media controls depend on the local bridge."),
        clipboard: createSetupItem("Clipboard History", "Needs Setup", false, "Clipboard history depends on the local bridge."),
        calendar: createSetupItem("Calendar", bridgeConfig.calendar && bridgeConfig.calendar.configured ? "Needs Setup" : "Optional", false, bridgeConfig.calendar && bridgeConfig.calendar.configured ? "Calendar was configured before. Start the bridge, then re-check it." : "Add an ICS feed if you want the Calendar widget."),
        weather: createSetupItem("Weather", bridgeConfig.weather && bridgeConfig.weather.configured ? "Needs Setup" : "Optional", false, bridgeConfig.weather && bridgeConfig.weather.configured ? "Weather was configured before. Start the bridge, then re-check it." : "Add an OpenWeather key if you want the Weather widget."),
        hue: createSetupItem("Philips Hue", bridgeConfig.hue && bridgeConfig.hue.configured ? "Needs Setup" : "Optional", false, bridgeConfig.hue && bridgeConfig.hue.configured ? "Hue was configured before. Start the bridge, then re-check it." : "Link your Hue Bridge only if you want local lighting controls."),
        unifi: createSetupItem("UniFi Network", "Checking", false, "Auxora checks for UniFi in the background."),
        frigate: createSetupItem("Camera Detection", bridgeConfig.frigate && bridgeConfig.frigate.configured ? "Needs Setup" : "Optional", false, bridgeConfig.frigate && bridgeConfig.frigate.configured ? "Start Auxora to reconnect to Frigate." : "Add a local Frigate address only if you want object-detection events.")
      }
    };
  }

  function getSetupItem(itemId) {
    return bridgeSetup && bridgeSetup.items && bridgeSetup.items[itemId]
      ? bridgeSetup.items[itemId]
      : createSetupItem(itemId, "Optional", false, "");
  }

  function isLocalBridgeBlockedByPageOrigin() {
    return window.location.protocol === "https:" && /^http:\/\/127\.0\.0\.1:\d+$/i.test(bridgeOrigin);
  }

  function setScale() {
    var profile = window.AuxoraLayout.classifyViewport(window.innerWidth, window.innerHeight);
    var browserLayout = !perfMode && profile.browser;

    if (document.body) {
      document.body.classList.toggle("dashboard-native-page--browser", browserLayout);
      document.body.classList.toggle("dashboard-native-page--adaptive", !perfMode);
      document.body.classList.toggle("dashboard-native-page--layout-compact", profile.compact);
      document.body.classList.toggle("dashboard-native-page--layout-portrait", profile.portrait);
      document.body.classList.toggle("dashboard-native-page--layout-ultrawide", profile.ultrawide);
      document.body.dataset.layoutClass = profile.layoutClass;
    }

    if (!perfMode) {
      document.documentElement.style.setProperty("--dashboard-scale", "1");
      return;
    }

    var scale = Math.min(window.innerWidth / stageWidth, window.innerHeight / stageHeight);
    document.documentElement.style.setProperty("--dashboard-scale", String(scale));
  }

  function initAmbientGraphics() {
    var canvas = document.getElementById("dashboard-ambient-canvas");
    var shell = document.getElementById("dashboard-stage-shell");
    var reducedMotionQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    var reducedMotion = Boolean(reducedMotionQuery && reducedMotionQuery.matches);
    var context;
    var width = 0;
    var height = 0;
    var deviceRatio = 1;
    var lanes = [];
    var pulses = [];
    var rafId = 0;
    var frameTimerId = 0;
    var ambientFrameIntervalMs = 1000 / 15;
    var ambientGraphicsEnabled = getPerformanceBudget() !== "battery" && getAnimationIntensityPercent() > 0;

    if (!ambientGraphicsEnabled && canvas) {
      canvas.style.display = "none";
      return;
    }

    if (!canvas || !shell || perfMode || getAnimationIntensityPercent() === 0) {
      return;
    }

    context = canvas.getContext("2d", { alpha: true });
    if (!context) {
      return;
    }

    function buildScene() {
      var laneCount = Math.max(9, Math.round(width / 210));
      var pulseCount = Math.max(24, Math.round(width / 84));
      lanes = [];
      pulses = [];

      for (var laneIndex = 0; laneIndex < laneCount; laneIndex += 1) {
        lanes.push({
          x: (laneIndex / Math.max(1, laneCount - 1)) * width,
          drift: 0.6 + ((laneIndex % 5) * 0.18),
          phase: laneIndex * 0.71,
          hue: laneIndex % 4
        });
      }

      for (var pulseIndex = 0; pulseIndex < pulseCount; pulseIndex += 1) {
        pulses.push({
          x: (pulseIndex * 157) % Math.max(1, width),
          y: 48 + ((pulseIndex * 89) % Math.max(1, height - 96)),
          speed: 0.28 + ((pulseIndex % 7) * 0.045),
          length: 42 + ((pulseIndex % 5) * 18),
          phase: pulseIndex * 0.41,
          hue: pulseIndex % 5
        });
      }
    }

    function resizeCanvas() {
      var bounds = shell.getBoundingClientRect();
      var nextWidth = Math.max(1, Math.round(bounds.width));
      var nextHeight = Math.max(1, Math.round(bounds.height));
      var nextRatio = Math.min(2, window.devicePixelRatio || 1);

      if (nextWidth === width && nextHeight === height && nextRatio === deviceRatio) {
        return;
      }

      width = nextWidth;
      height = nextHeight;
      deviceRatio = nextRatio;
      canvas.width = Math.round(width * deviceRatio);
      canvas.height = Math.round(height * deviceRatio);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      context.setTransform(deviceRatio, 0, 0, deviceRatio, 0, 0);
      buildScene();
    }

    function laneColor(index, alpha) {
      var value = ambientCanvasPalette[index % Math.max(1, ambientCanvasPalette.length)] || "#ffffff";
      var hex = parseHexColor(value);
      var rgb = String(value).match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
      if (hex) {
        return rgbaFromHex(hex, alpha);
      }
      if (rgb) {
        return "rgba(" + Math.round(Number(rgb[1])) + ", " + Math.round(Number(rgb[2])) + ", " + Math.round(Number(rgb[3])) + ", " + alpha + ")";
      }
      return "rgba(255, 255, 255, " + alpha + ")";
    }

    function pauseAnimation() {
      if (frameTimerId) {
        window.clearTimeout(frameTimerId);
        frameTimerId = 0;
      }
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      canvas.dataset.ambientMotion = "paused";
    }

    // The background is drawn only when it can be seen and no game is running.
    // A game gets the machine to itself; a hidden canvas (Night, the game and battery budgets,
    // motion off, clean readability) is not worth fifteen frames a second.
    // Whether the canvas is showing is read from layout and style, which is not free, so it is worked
    // out when something changes (see the observer below) and remembered, not asked every frame.
    var drawable = false;

    function refreshDrawable() {
      drawable = !document.body.hasAttribute("data-game-running")
        && canvas.getClientRects().length > 0
        && parseFloat(window.getComputedStyle(canvas).opacity) > 0.01;
    }

    // The motion is for someone using the dashboard. A minute after the last touch or key it rests on
    // its last frame, so a dashboard that is only being glanced at costs nothing to keep on screen.
    var restAfterMs = 60000;
    var lastTouchAt = Date.now();

    function canDraw() {
      return !document.hidden && !reducedMotion && drawable && Date.now() - lastTouchAt < restAfterMs;
    }

    function noteTouch() {
      lastTouchAt = Date.now();
      scheduleFrame(true);
    }

    // The page coming back, or motion being allowed again, counts as use: check the canvas afresh.
    function wake() {
      refreshDrawable();
      noteTouch();
    }

    function scheduleFrame(immediate) {
      if (frameTimerId || rafId) {
        return;
      }
      if (!canDraw()) {
        pauseAnimation();
        return;
      }

      canvas.dataset.ambientMotion = "running";
      frameTimerId = window.setTimeout(function () {
        frameTimerId = 0;
        if (!canDraw()) {
          pauseAnimation();
          return;
        }
        rafId = window.requestAnimationFrame(function (timestamp) {
          rafId = 0;
          draw(timestamp);
        });
      }, immediate ? 0 : ambientFrameIntervalMs);
    }

    function draw(timestamp) {
      if (!canDraw()) {
        pauseAnimation();
        return;
      }

      var time = timestamp * 0.001;
      resizeCanvas();
      context.clearRect(0, 0, width, height);

      context.save();
      context.globalCompositeOperation = "screen";

      lanes.forEach(function (lane, index) {
        var sway = Math.sin(time * lane.drift + lane.phase) * 38;
        var startX = lane.x + sway;
        var gradient = context.createLinearGradient(startX, 0, startX + 120, height);
        gradient.addColorStop(0, laneColor(lane.hue, 0));
        gradient.addColorStop(0.36, laneColor(lane.hue, 0.14));
        gradient.addColorStop(1, laneColor(lane.hue + 1, 0));

        context.strokeStyle = gradient;
        context.lineWidth = index % 3 === 0 ? 2 : 1;
        context.beginPath();
        context.moveTo(startX - 180, height + 30);
        context.lineTo(startX + 160, -30);
        context.stroke();
      });

      pulses.forEach(function (pulse) {
        var travel = (pulse.x + (time * 140 * pulse.speed)) % (width + 180);
        var y = pulse.y + Math.sin(time * 1.4 + pulse.phase) * 18;
        var alpha = 0.16 + (Math.sin(time * 2 + pulse.phase) + 1) * 0.07;

        context.fillStyle = laneColor(pulse.hue, alpha);
        context.fillRect(travel - pulse.length, y, pulse.length, 2);
        context.fillStyle = laneColor(pulse.hue + 1, alpha * 0.7);
        context.fillRect(travel + 8, y + 10, Math.max(10, pulse.length * 0.38), 1);
      });

      context.strokeStyle = "rgba(255, 255, 255, 0.08)";
      context.lineWidth = 1;
      context.beginPath();
      for (var point = 0; point <= 72; point += 1) {
        var x = (point / 72) * width;
        var wave = height * 0.5
          + Math.sin(point * 0.36 + time * 1.3) * 26
          + Math.sin(point * 0.11 - time * 0.7) * 42;
        if (point === 0) {
          context.moveTo(x, wave);
        } else {
          context.lineTo(x, wave);
        }
      }
      context.stroke();

      context.restore();
      scheduleFrame(false);
    }

    function handleReducedMotionChange(event) {
      reducedMotion = Boolean(event && event.matches);
      if (reducedMotion) {
        pauseAnimation();
        context.clearRect(0, 0, width, height);
        return;
      }
      if (!document.hidden) {
        // Turning motion back on is someone asking to see it: look again and start the minute over.
        resizeCanvas();
        wake();
      }
    }

    resizeCanvas();
    refreshDrawable();
    if (reducedMotion) {
      pauseAnimation();
    } else {
      scheduleFrame(true);
    }
    if (reducedMotionQuery) {
      if (typeof reducedMotionQuery.addEventListener === "function") {
        reducedMotionQuery.addEventListener("change", handleReducedMotionChange);
      } else if (typeof reducedMotionQuery.addListener === "function") {
        reducedMotionQuery.addListener(handleReducedMotionChange);
      }
    }
    window.addEventListener("resize", resizeCanvas);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        pauseAnimation();
        return;
      }
      resizeCanvas();
      wake();
    });
    window.addEventListener("pagehide", function () {
      pauseAnimation();
    });
    document.addEventListener("pointerdown", noteTouch, { capture: true, passive: true });
    document.addEventListener("keydown", noteTouch, true);
    // While paused nothing runs. A change of theme, Profile, setting or game state is what can make
    // the canvas drawable again, and each of those changes an attribute on the page or its root.
    if (typeof MutationObserver === "function") {
      var presentationObserver = new MutationObserver(function () { refreshDrawable(); scheduleFrame(true); });
      presentationObserver.observe(document.body, { attributes: true, attributeFilter: ["class", "data-scene", "data-game-running"] });
      presentationObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme", "data-theme-variant"] });
    }
    window.addEventListener("pageshow", function () {
      if (!document.hidden && !reducedMotion) {
        wake();
      }
    });
  }

  function normalizeOpacityPercent(value) {
    var parsed = Number(value);
    if (!Number.isFinite(parsed)) {
      return 100;
    }
    return Math.max(35, Math.min(100, Math.round(parsed)));
  }

  function normalizeChoice(value, fallback, allowed) {
    var normalized = String(value || "").trim().toLowerCase();
    return allowed.indexOf(normalized) >= 0 ? normalized : fallback;
  }

  function normalizeReleaseChannelForVersion(value, version) {
    var channel = normalizeChoice(value, "stable", ["stable", "beta", "nightly"]);
    var productVersion = String(version || "").trim().toLowerCase();
    var prereleaseIndex = productVersion.indexOf("-");
    var prerelease = prereleaseIndex >= 0 ? productVersion.slice(prereleaseIndex + 1) : "";
    if (!prerelease) {
      return channel;
    }
    if (prerelease.indexOf("nightly") !== -1) {
      return "nightly";
    }
    return channel === "nightly" ? "nightly" : "beta";
  }

  function getPerformanceBudget() {
    return normalizeChoice(getSetting("performanceBudget"), "balanced", ["balanced", "battery", "game", "max"]);
  }

  // Panel text is sized in rem, so one step on the root scales all of it.
  function getTextSize() {
    return normalizeChoice(getSetting("textSize"), "normal", ["normal", "large", "larger"]);
  }

  function getThemeReadability() {
    return normalizeChoice(getSetting("themeReadability"), "normal", ["normal", "clean", "high-contrast", "visor"]);
  }

  function normalizeAnimationPercent(value) {
    var parsed = Number(value);
    if (!Number.isFinite(parsed)) {
      return 100;
    }
    return Math.max(0, Math.min(140, Math.round(parsed)));
  }

  function getDashboardOpacityPercent() {
    return normalizeOpacityPercent(getSetting("dashboardOpacity"));
  }

  function getAnimationIntensityPercent() {
    return normalizeAnimationPercent(getSetting("animationIntensity"));
  }

  function normalizeThemeId(value) {
    return window.AuxoraThemes.normalizeId(value);
  }

  function normalizeAccentMode(value) {
    return String(value || "").trim().toLowerCase() === "custom" ? "custom" : "preset";
  }

  function normalizeThemeVariantPreference(value) {
    var requested = String(value || "").trim().toLowerCase();
    return ["auto", "standard", "night"].indexOf(requested) === -1 ? "auto" : requested;
  }

  function getProductTheme(themeId) {
    return window.AuxoraThemes.get(themeId || getSetting("themeId") || defaultSettings.themeId);
  }

  function parseHexColor(value) {
    var match = String(value || "").trim().match(/^#?([0-9a-f]{6})$/i);
    if (!match) {
      return null;
    }

    return "#" + match[1].toLowerCase();
  }

  function hexToRgb(value) {
    var normalized = parseHexColor(value);
    if (!normalized) {
      return null;
    }

    return {
      r: parseInt(normalized.slice(1, 3), 16),
      g: parseInt(normalized.slice(3, 5), 16),
      b: parseInt(normalized.slice(5, 7), 16)
    };
  }

  function rgbaFromHex(value, alpha) {
    var rgb = hexToRgb(value);
    if (!rgb) {
      return "rgba(43, 77, 125, " + alpha + ")";
    }

    return "rgba(" + rgb.r + ", " + rgb.g + ", " + rgb.b + ", " + alpha + ")";
  }

  function rgbToHex(rgb) {
    function toHex(value) {
      return Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, "0");
    }

    return "#" + toHex(rgb.r) + toHex(rgb.g) + toHex(rgb.b);
  }

  function mixHexColors(value, target, amount) {
    var sourceRgb = hexToRgb(value);
    var targetRgb = hexToRgb(target);
    if (!sourceRgb || !targetRgb) {
      return null;
    }

    return rgbToHex({
      r: sourceRgb.r + ((targetRgb.r - sourceRgb.r) * amount),
      g: sourceRgb.g + ((targetRgb.g - sourceRgb.g) * amount),
      b: sourceRgb.b + ((targetRgb.b - sourceRgb.b) * amount)
    });
  }

  function relativeLuminanceForHex(value) {
    var rgb = hexToRgb(value);
    function channel(valuePart) {
      var normalized = valuePart / 255;
      return normalized <= 0.04045 ? normalized / 12.92 : Math.pow((normalized + 0.055) / 1.055, 2.4);
    }
    if (!rgb) {
      return null;
    }

    return (0.2126 * channel(rgb.r)) + (0.7152 * channel(rgb.g)) + (0.0722 * channel(rgb.b));
  }

  function contrastRatioForHex(foreground, background) {
    var foregroundLuminance = relativeLuminanceForHex(foreground);
    var backgroundLuminance = relativeLuminanceForHex(background);
    var lighter;
    var darker;
    if (foregroundLuminance === null || backgroundLuminance === null) {
      return 0;
    }

    lighter = Math.max(foregroundLuminance, backgroundLuminance);
    darker = Math.min(foregroundLuminance, backgroundLuminance);
    return (lighter + 0.05) / (darker + 0.05);
  }

  function contrastSafeTextColor(value) {
    var normalized = parseHexColor(value);
    var blackContrast;
    var whiteContrast;
    if (!normalized) {
      return "#ffffff";
    }

    blackContrast = contrastRatioForHex("#000000", normalized);
    whiteContrast = contrastRatioForHex("#ffffff", normalized);
    return blackContrast >= whiteContrast ? "#000000" : "#ffffff";
  }

  function contrastSafeAccentTextColor(value, backgrounds) {
    var normalized = parseHexColor(value);
    var validBackgrounds = (backgrounds || []).map(parseHexColor).filter(Boolean);
    var best = null;

    function minimumContrast(candidate) {
      return validBackgrounds.reduce(function (minimum, background) {
        return Math.min(minimum, contrastRatioForHex(candidate, background));
      }, Number.POSITIVE_INFINITY);
    }

    if (!normalized || !validBackgrounds.length) {
      return "#ffffff";
    }
    if (minimumContrast(normalized) >= 4.5) {
      return normalized;
    }

    ["#ffffff", "#000000"].forEach(function (target) {
      var step;
      for (step = 1; step <= 100; step += 1) {
        var candidate = mixHexColors(normalized, target, step / 100);
        var ratio = minimumContrast(candidate);
        if (ratio >= 4.5) {
          if (!best || step < best.step || (step === best.step && ratio > best.ratio)) {
            best = { color: candidate, step: step, ratio: ratio };
          }
          break;
        }
      }
    });

    if (best) {
      return best.color;
    }
    return minimumContrast("#ffffff") >= minimumContrast("#000000") ? "#ffffff" : "#000000";
  }

  function getThemeSurfaceColors(theme) {
    var style = window.getComputedStyle(document.documentElement);
    var colors = [
      style.getPropertyValue("--theme-page").trim(),
      style.getPropertyValue("--theme-surface-primary").trim(),
      style.getPropertyValue("--theme-surface-secondary").trim(),
      style.getPropertyValue("--theme-surface-elevated").trim()
    ].map(parseHexColor).filter(Boolean);
    // Night and high contrast may use a different palette from the preset.
    // Mixing the light preset fallback with those dark surfaces is unreadable.
    return colors.length ? colors : [theme && theme.page].filter(Boolean);
  }

  function removeInlineThemeOverrides() {
    [
      "--theme-accent", "--theme-accent-text", "--theme-accent-secondary", "--theme-on-accent", "--theme-accent-soft", "--theme-accent-border", "--theme-accent-glow",
      "--color-accent", "--color-accent-soft", "--dashboard-accent", "--dashboard-secondary", "--dashboard-warm",
      "--dashboard-accent-glow", "--dashboard-secondary-glow", "--dashboard-warm-glow", "--dashboard-theme-bg"
    ].forEach(function (name) {
      document.documentElement.style.removeProperty(name);
      if (document.body) {
        document.body.style.removeProperty(name);
      }
    });
  }

  function setInlineThemeOverride(name, value) {
    document.documentElement.style.setProperty(name, value);
    if (document.body) {
      document.body.style.setProperty(name, value);
    }
  }

  function resolveThemeVariant() {
    var preference = normalizeThemeVariantPreference(getSetting("themeVariant"));
    var scenes = bridgeConfig && bridgeConfig.scenes ? bridgeConfig.scenes : {};
    var profiles = Array.isArray(scenes.profiles) ? scenes.profiles : [];
    var active = scenes.activeScene || profiles.filter(function (scene) {
      return scene && scene.id === scenes.activeSceneId;
    })[0];
    var nativeVariant = String(scenes.themeVariant || (active && active.themeVariant) || "").trim().toLowerCase();
    var hour;
    if (preference !== "auto") {
      return preference;
    }
    if (nativeVariant === "night" || nativeVariant === "standard") {
      return nativeVariant;
    }
    if (active && active.id === "scene-night") {
      return "night";
    }
    hour = new Date().getHours();
    return hour >= 22 || hour < 7 ? "night" : "standard";
  }

  // Removed with the Game HUD's keyword looks in the next step of Phase 3.
  function isLiveGameThemeActive() {
    return isLiveGameSessionTinted() && !gameHasOwnProfile(gameForAutoOpen(gameActivity));
  }

  function isLiveGameSessionTinted() {
    // Keep presentation stable until a reliable poll confirms the session ended.
    return String(getSetting("gameModeAutoTune") || "1") !== "0"
      && Boolean(gameFaceLastActiveId);
  }

  function refreshAmbientCanvasPalette() {
    var style = window.getComputedStyle(document.body || document.documentElement);
    ambientCanvasPalette = [
      style.getPropertyValue("--theme-ambient-canvas-a").trim() || style.getPropertyValue("--theme-accent").trim(),
      style.getPropertyValue("--theme-ambient-canvas-b").trim() || style.getPropertyValue("--theme-accent-secondary").trim(),
      style.getPropertyValue("--theme-ambient-canvas-c").trim() || style.getPropertyValue("--theme-ambient-rim").trim()
    ].filter(Boolean);
    if (!ambientCanvasPalette.length) {
      ambientCanvasPalette = ["#ffffff"];
    }
  }

  function applyDashboardOpacity() {
    var ratio = getDashboardOpacityPercent() / 100;
    document.documentElement.style.setProperty("--dashboard-surface-opacity", String(ratio));
    document.documentElement.style.setProperty("--dashboard-widget-opacity", String(ratio));
  }

  function applyDashboardPresentation() {
    var theme = getProductTheme();
    var customAccent = normalizeAccentMode(getSetting("accentMode")) === "custom" ? parseHexColor(getSetting("customAccentColor")) : null;
    var gameAccent = isLiveGameThemeActive() ? parseHexColor(getSetting("gameModeAccent")) : null;
    var gameSecondary = isLiveGameThemeActive() ? parseHexColor(getSetting("gameModeSecondary")) : null;
    var accent = gameAccent || customAccent || theme.accent;
    var intensity = getAnimationIntensityPercent();
    var budget = getPerformanceBudget();
    var readability = getThemeReadability();
    var variant = resolveThemeVariant();
    var effectiveIntensity = intensity;

    if (budget === "battery") {
      effectiveIntensity = Math.min(effectiveIntensity, 18);
    } else if (budget === "game") {
      effectiveIntensity = Math.min(effectiveIntensity, 32);
    }

    applyDashboardOpacity();
    removeInlineThemeOverrides();
    document.documentElement.setAttribute("data-theme", theme.id);
    document.documentElement.setAttribute("data-theme-variant", variant);
    document.documentElement.setAttribute("data-readability", readability);
    document.documentElement.setAttribute("data-text-size", getTextSize());
    if (document.body) {
      document.body.setAttribute("data-theme", theme.id);
      document.body.setAttribute("data-theme-variant", variant);
      document.body.setAttribute("data-performance-budget", budget);
      document.body.setAttribute("data-readability", readability);
      document.body.classList.toggle("dashboard-native-page--motion-low", effectiveIntensity > 0 && effectiveIntensity <= 35);
      document.body.classList.toggle("dashboard-native-page--motion-off", effectiveIntensity === 0);
      document.body.classList.toggle("dashboard-native-page--budget-battery", budget === "battery");
      document.body.classList.toggle("dashboard-native-page--budget-game", budget === "game");
      document.body.classList.toggle("dashboard-native-page--budget-max", budget === "max");
      document.body.classList.toggle("dashboard-native-page--readability-clean", readability === "clean");
      document.body.classList.toggle("dashboard-native-page--readability-high-contrast", readability === "high-contrast");
      document.body.classList.toggle("dashboard-native-page--readability-visor", readability === "visor");
    }

    setInlineThemeOverride("--theme-accent-text", contrastSafeAccentTextColor(accent, getThemeSurfaceColors(theme)));
    if (customAccent || gameAccent) {
      setInlineThemeOverride("--theme-accent", accent);
      setInlineThemeOverride("--theme-on-accent", contrastSafeTextColor(accent));
      setInlineThemeOverride("--theme-accent-soft", rgbaFromHex(accent, 0.14));
      setInlineThemeOverride("--theme-accent-border", rgbaFromHex(accent, 0.58));
      setInlineThemeOverride("--theme-accent-glow", rgbaFromHex(accent, 0.22));
    }
    if (gameSecondary) {
      setInlineThemeOverride("--theme-accent-secondary", gameSecondary);
    }
    document.documentElement.style.setProperty("--dashboard-aura-opacity", String(effectiveIntensity / 100));

    refreshAmbientCanvasPalette();

    renderDashboardChromeState();
  }

  function getParam(name) {
    var value = params.get(name);
    return value == null || value === "" ? "" : value;
  }

  function loadAssetRevision() {
    if (assetRevision) {
      return Promise.resolve(assetRevision);
    }

    return fetch("./assets/revision.json", {
      cache: "no-store"
    }).then(function (response) {
      return response.ok ? response.json() : {};
    }).then(function (payload) {
      assetRevision = text(payload && payload.assetRevision, "local");
      return assetRevision;
    }, function () {
      assetRevision = "local";
      return assetRevision;
    });
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function patchDashboardDom(node, html) {
    var patch = window.InlineWidgets && window.InlineWidgets.runtime && window.InlineWidgets.runtime.patchStableDom;
    var range;
    if (!node) {
      return null;
    }
    if (typeof patch === "function") {
      return patch(node, html);
    }
    range = document.createRange();
    range.selectNodeContents(node);
    node.replaceChildren(range.createContextualFragment(String(html || "").trim()));
    return node.firstElementChild;
  }

  function text(value, fallback) {
    return typeof value === "string" && value.trim() ? value.trim() : fallback;
  }

  function setText(nodeId, value) {
    var node = document.getElementById(nodeId);
    if (node) {
      node.textContent = value;
    }
  }

  function setStatus(nodeId, text, tone) {
    var node = document.getElementById(nodeId);
    if (!node) {
      return;
    }
    node.textContent = text;
    if (tone) {
      node.setAttribute("data-tone", tone);
    } else {
      node.removeAttribute("data-tone");
    }
  }

  function isTouchLockEnabled() {
    return String(getSetting("touchLockMode") || "") === "1";
  }

  function isGameFocusActive() {
    return currentWidgetId === "game-mode"
      && gameActivity
      && gameActivity.active
      && gameActivity.activeGame;
  }

  function renderDashboardChromeState() {
    var locked = isTouchLockEnabled();
    var railNode = document.querySelector(".router-rail");
    var viewerNode = document.querySelector(".router-viewer");
    var quickScrimNode = document.getElementById("dashboard-quick-scrim");
    if (locked) {
      settingsDrawerOpen = false;
    }

    if (document.body) {
      document.body.classList.toggle("dashboard-native-page--settings-open", settingsDrawerOpen && !locked);
      document.body.classList.toggle("dashboard-native-page--settings-closed", !settingsDrawerOpen || locked);
      document.body.classList.toggle("dashboard-native-page--touch-locked", locked);
      document.body.classList.toggle("dashboard-native-page--game-focus-active", isGameFocusActive());
    }



    if (touchLockToggleNode) {
      touchLockToggleNode.textContent = locked ? "Touch Locked" : "Touch Lock";
      touchLockToggleNode.classList.toggle("is-active", locked);
      touchLockToggleNode.setAttribute("data-tone", locked ? "good" : "muted");
    }

    if (touchUnlockNode) {
      touchUnlockNode.classList.toggle("is-hidden", !locked);
      touchUnlockNode.setAttribute("aria-hidden", locked ? "false" : "true");
    }

    var quickOpen = isDrawerOpen(quickDrawerNode);
    [railNode, viewerNode].forEach(function (node) {
      if (node) {
        node.toggleAttribute("inert", locked || quickOpen);
      }
    });
    [quickDrawerNode, quickScrimNode].forEach(function (node) {
      if (node) {
        node.toggleAttribute("inert", locked);
      }
    });

    if (touchLockScrimNode) {
      touchLockScrimNode.classList.toggle("is-hidden", !locked);
    }
  }

  function blockLockedInteraction(event) {
    if (!isTouchLockEnabled()) {
      return;
    }
    if (touchUnlockNode && (event.target === touchUnlockNode || touchUnlockNode.contains(event.target))) {
      return;
    }
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.type === "click" || event.type === "touchstart") {
      showTouchFeedback("Touch locked — use Unlock Touch");
    }
  }

  function setTouchLockEnabled(enabled) {
    if (enabled) {
      quickDrawerOpener = null;
      setQuickDrawerOpen(false);
    }
    dashboardSettings.touchLockMode = enabled ? "1" : "0";
    storedSettings.touchLockMode = dashboardSettings.touchLockMode;
    persistSettings();
    renderDashboardChromeState();
    showTouchFeedback(enabled ? "Touch locked" : "Touch unlocked");
    window.setTimeout(function () {
      var focusTarget = enabled ? touchUnlockNode : touchLockToggleNode;
      if (focusTarget && typeof focusTarget.focus === "function") {
        focusTarget.focus({ preventScroll: true });
      }
    }, 0);
    if (!enabled) {
      maybeOpenPendingGameFace();
    }
  }

  function toggleSettingsDrawer() {
    if (isTouchLockEnabled()) {
      return;
    }
    settingsDrawerOpen = !settingsDrawerOpen;
    renderDashboardChromeState();
    showTouchFeedback(settingsDrawerOpen ? "Settings open" : "Settings tucked away");
    if (!settingsDrawerOpen) {
      maybeOpenPendingGameFace();
    }
  }

  function showTouchFeedback(message) {
    if (!message) {
      return;
    }

    if (!touchFeedbackNode) {
      touchFeedbackNode = document.getElementById("dashboard-touch-feedback");
    }
    if (!touchFeedbackNode) {
      return;
    }

    window.clearTimeout(touchFeedbackTimerId);
    touchFeedbackNode.textContent = message;
    touchFeedbackNode.classList.remove("is-hidden");
    touchFeedbackNode.classList.remove("is-active");
    void touchFeedbackNode.offsetWidth;
    touchFeedbackNode.classList.add("is-active");

    touchFeedbackTimerId = window.setTimeout(function () {
      touchFeedbackNode.classList.remove("is-active");
      touchFeedbackNode.classList.add("is-hidden");
    }, 1100);
  }

  function formatDashboardError(error) {
    if (!error) {
      return "Unknown dashboard error.";
    }

    if (typeof error === "string") {
      return error;
    }

    if (error && typeof error.message === "string" && error.message.trim()) {
      return error.message.trim();
    }

    try {
      return JSON.stringify(error);
    } catch (jsonError) {
      return String(error);
    }
  }

  function reportFatalDashboardError(title, error, copy) {
    var detail = formatDashboardError(error);
    var loading = loadingNode || document.getElementById("dashboard-widget-loading");
    var empty = emptyNode || document.getElementById("dashboard-widget-empty");

    console.error(title + ": " + detail, error);

    if (loading) {
      loading.classList.add("is-hidden");
    }

    setStatus("dashboard-status", "Error", "danger");
    setText("dashboard-widget-empty-title", title);
    setText("dashboard-widget-empty-copy", detail);

    if (empty) {
      empty.classList.remove("is-hidden");
    }

  }

  function reportBackgroundDashboardError(title, error) {
    console.warn(title + ": " + formatDashboardError(error), error);
    showTouchFeedback("Background task failed");
  }

  function clearWidgetError() {
    if (widgetErrorNode) {
      widgetErrorNode.classList.add("is-hidden");
    }
  }

  function reportWidgetError(widget, error, phase, generation) {
    if (generation !== widgetErrorGeneration || !widget || widget.id !== currentWidgetId) {
      return;
    }
    console.error("Panel " + phase + " failed: " + formatDashboardError(error), error);
    setText("dashboard-widget-error-title", getWidgetTitle(widget) + " stopped");
    setText("dashboard-widget-error-copy", "This panel stopped while " + phase + ". Navigation and the other Auxora panels are still available.");
    if (widgetErrorNode) {
      widgetErrorNode.dataset.widgetId = widget.id;
      widgetErrorNode.dataset.phase = phase;
      widgetErrorNode.dataset.diagnostic = widget.id + ":" + phase + ":" + formatDashboardError(error).slice(0, 240);
      widgetErrorNode.classList.remove("is-hidden");
    }
  }

  function setQueryParam(name, value) {
    try {
      var nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set(name, value);
      window.history.replaceState({}, "", nextUrl.toString());
    } catch (error) {
      console.warn("Unable to persist query param", error);
    }
  }

  function buildUrl(base, pathname, query) {
    var url = new URL(pathname, base);
    Object.keys(query || {}).forEach(function (key) {
      var value = query[key];
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, value);
      }
    });
    return url.toString();
  }

  function fetchWithTimeout(url, options, timeoutMs, readResponse) {
    var fetchOptions = Object.assign({}, options || {});
    var callerSignal = fetchOptions.signal;
    var controller = new AbortController();

    fetchOptions.signal = controller.signal;

    return new Promise(function (resolve, reject) {
      var settled = false;
      var timerId = window.setTimeout(function () {
        abortRequest(new Error("Request timed out"));
      }, timeoutMs);

      function finish(callback, value) {
        if (settled) {
          return;
        }
        settled = true;
        window.clearTimeout(timerId);
        if (callerSignal) {
          callerSignal.removeEventListener("abort", forwardCallerAbort);
        }
        callback(value);
      }

      function abortRequest(reason) {
        if (settled) {
          return;
        }
        controller.abort(reason);
        finish(reject, reason === undefined ? controller.signal.reason : reason);
      }

      function forwardCallerAbort() {
        abortRequest(callerSignal.reason);
      }

      if (callerSignal) {
        if (callerSignal.aborted) {
          forwardCallerAbort();
          return;
        }
        callerSignal.addEventListener("abort", forwardCallerAbort, { once: true });
      }

      Promise.resolve().then(function () {
        if (settled) {
          return;
        }
        return fetch(url, fetchOptions);
      }).then(function (response) {
        if (!settled) {
          // Keep the deadline and caller signal active until the response body is consumed.
          return readResponse ? readResponse(response) : response;
        }
      }).then(function (value) {
        finish(resolve, value);
      }, function (error) {
        finish(reject, error);
      });
    });
  }

  function fetchJson(url, timeoutMs, options) {
    return fetchWithTimeout(url, Object.assign({
      cache: "no-store"
    }, options || {}), timeoutMs || 5000, function (response) {
      if (!response.ok) {
        throw new Error("Request failed with status " + response.status);
      }
      return response.json();
    });
  }

  function postJson(url, body, timeoutMs, options) {
    var requestOptions = options || {};
    var headers = Object.assign({
      "Content-Type": "application/json"
    }, requestOptions.headers || {});
    if (typeof window.XenonSessionToken === "string" && window.XenonSessionToken) {
      headers["X-Xenon-Session"] = window.XenonSessionToken;
    }
    return fetchWithTimeout(url, Object.assign({}, requestOptions, {
      method: "POST",
      cache: "no-store",
      headers: headers,
      body: JSON.stringify(body || {})
    }), timeoutMs || 8000, function (response) {
      if (!response.ok) {
        return response.json().catch(function () {
          return {};
        }).then(function (payload) {
          throw new Error(payload.error || payload.message || ("Request failed with status " + response.status));
        });
      }
      return response.json().catch(function () {
        return {};
      });
    });
  }

  function fetchBridgeHealth() {
    return fetchJson(buildUrl(bridgeOrigin, "/api/health"), 5000);
  }

  function fetchBridgeConfig() {
    return fetchJson(buildUrl(bridgeOrigin, "/api/config"), 5000);
  }

  function maybeCheckForAvailableUpdate() {
    var channel;
    if (updateAvailabilityChecked || getSetting("updateNotifications") !== "1" || bridgeReachable !== true) {
      return;
    }

    updateAvailabilityChecked = true;
    publishSurfaceStatus("updates", "Checking", "muted", "Checking the selected release channel.");
    channel = getSetting("updateChannel") || (bridgeConfig.dashboard && bridgeConfig.dashboard.releaseChannel) || "stable";
    fetchJson(buildUrl(bridgeOrigin, "/api/releases/latest", { channel: channel }), 8500).then(function (payload) {
      if (payload && payload.status === "live") {
        publishSurfaceStatus("updates", "Ready", payload.updateAvailable ? "warn" : "good", payload.updateAvailable ? "Update available" : "Up to date");
      } else {
        publishSurfaceStatus("updates", "Degraded", "warn", "Release check did not complete.");
      }
      if (payload && payload.status === "live" && payload.updateAvailable) {
        showTouchFeedback("Update " + text(payload.latestVersion, "available") + " is ready in Updates");
      }
    }).catch(function (error) {
      publishSurfaceStatus("updates", "Degraded", "warn", "Release check failed.");
      console.warn("Background update check failed", error);
    });
  }

  function maybeCheckRecoveryAvailability() {
    if (recoveryAvailabilityChecked || bridgeReachable !== true) {
      return;
    }

    recoveryAvailabilityChecked = true;
    if (currentWidgetId === "installer") {
      return;
    }

    publishSurfaceStatus("installer", "Checking", "muted", "Checking recovery actions.");
    fetchJson(buildUrl(bridgeOrigin, "/api/recovery"), 7000).then(function (payload) {
      if (currentWidgetId === "installer") {
        return;
      }
      publishSurfaceStatus(
        "installer",
        payload && payload.status === "ready" ? "Ready" : "Waiting for display",
        payload && payload.status === "ready" ? "good" : "warn",
        text(payload && payload.message, "Recovery actions checked")
      );
    }).catch(function () {
      if (currentWidgetId !== "installer") {
        publishSurfaceStatus("installer", "Unavailable", "danger", "Recovery actions unavailable.");
      }
    });
  }

  function fetchGameActivity() {
    return fetchJson(buildUrl(bridgeOrigin, "/api/game/activity"), 4200);
  }

  function fetchLaunchers() {
    return fetchJson(buildUrl(bridgeOrigin, "/api/launchers"), 4200);
  }

  function getBridgeRefreshInterval() {
    var budget = getPerformanceBudget();
    if (budget === "battery") {
      return 60000;
    }
    if (budget === "game") {
      return 45000;
    }
    if (budget === "max") {
      return 15000;
    }
    return 30000;
  }

  function scheduleBridgeRefreshLoop() {
    window.setTimeout(function () {
      refreshBridgeState({
        skipFrameReload: true
      }).catch(function (error) {
        reportBackgroundDashboardError(
          "Dashboard refresh failed",
          error
        );
      }).then(function () {
        scheduleBridgeRefreshLoop();
      });
    }, getBridgeRefreshInterval());
  }

  function getGameActivityRefreshInterval() {
    var budget = getPerformanceBudget();
    if (budget === "battery") {
      return 12000;
    }
    if (budget === "max" || budget === "game") {
      return 4000;
    }
    return 8000;
  }

  function getNowStripRefreshInterval() {
    var budget = getPerformanceBudget();
    if (budget === "battery") {
      return 15000;
    }
    if (budget === "game") {
      return 12000;
    }
    if (budget === "max") {
      return 5000;
    }
    return 8000;
  }

  function getLauncherDockRefreshInterval() {
    var budget = getPerformanceBudget();
    if (budget === "battery") {
      return 60000;
    }
    if (budget === "game") {
      return 45000;
    }
    if (budget === "max") {
      return 15000;
    }
    return 30000;
  }

  function activeGameIdFromPayload(payload) {
    var activeGame = gameForAutoOpen(payload);
    if (!activeGame) {
      return "";
    }

    return String(activeGame.id || activeGame.appId || activeGame.processName || activeGame.name || "");
  }

  function isGameFaceAutoOpenEnabled() {
    return String(getSetting("gameModeAutoFace") || "1") !== "0";
  }

  function gameProfiles() {
    var scenes = bridgeConfig && bridgeConfig.scenes;
    return (scenes && Array.isArray(scenes.profiles) ? scenes.profiles : []).filter(function (profile) {
      return profile && profile.themeVariant !== "night";
    });
  }

  function gameRuleValues(profile) {
    return (Array.isArray(profile.rules) ? profile.rules : []).filter(function (rule) {
      return rule && rule.type === "game" && rule.enabled !== false;
    }).map(function (rule) {
      return { value: String(rule.value || "").trim().toLowerCase(), priority: Number(rule.priority) || 0 };
    });
  }

  // Keys the host gives a game for its executable. A rule holding one never matches by name.
  // Keep in step with GameActivityService.IsFixedGameKey.
  var fixedGameKeys = ["wow-forever", "diablo-iv", "diablo-immortal", "diablo-iii", "world-of-warcraft", "overwatch-2",
    "hearthstone", "starcraft-ii", "starcraft", "heroes-of-the-storm", "call-of-duty"];

  // Whether a game rule picks this game, as SceneService.RuleMatches decides it: an empty rule takes
  // any game; otherwise the rule is the game's key, or words found in the game's name.
  function gameRuleMatches(rule, game) {
    var gameKey = String(game && game.gameKey || "").toLowerCase();
    var name = String(game && game.name || "").toLowerCase();
    if (!rule.value) {
      return Boolean(gameKey || name);
    }
    return rule.value === gameKey || (fixedGameKeys.indexOf(rule.value) === -1 && name.indexOf(rule.value) !== -1);
  }

  // True when a Profile names this game, by key or by name, so the game is "programmed in".
  function gameHasOwnProfile(game) {
    return Boolean(game) && gameProfiles().some(function (profile) {
      return gameRuleValues(profile).some(function (rule) { return Boolean(rule.value) && gameRuleMatches(rule, game); });
    });
  }

  // The Profile the native host will activate for this game: a rule naming the game by key or name,
  // otherwise the any-game rule. Highest priority wins, then name, as in SceneService.Evaluate.
  function profileForGame(game) {
    var best = null;
    var bestPriority = -1;
    if (!game) {
      return null;
    }
    gameProfiles().forEach(function (profile) {
      gameRuleValues(profile).forEach(function (rule) {
        if (!gameRuleMatches(rule, game)) {
          return;
        }
        if (rule.priority > bestPriority
          || (best && rule.priority === bestPriority && String(profile.name || "") < String(best.name || ""))) {
          best = profile;
          bestPriority = rule.priority;
        }
      });
    });
    return best;
  }

  function gameForAutoOpen(payload) {
    if (!payload || payload.supported === false || payload.stale
      || payload.status === "error" || payload.status === "unavailable") {
      return null;
    }
    var game = payload && payload.active && payload.activeGame;
    if (!game || gameHasOwnProfile(game)) {
      return game || null;
    }
    // A game with its own Profile wins over a higher-confidence game that is still open.
    var candidates = Array.isArray(payload.candidates) ? payload.candidates : [];
    return candidates.filter(gameHasOwnProfile)[0] || game;
  }

  // The panel a game opens: its Profile's home panel, or the Game HUD.
  function gameHomeWidgetId(payload) {
    var profile = profileForGame(gameForAutoOpen(payload));
    var widgetId = profile && profile.homeWidget ? String(profile.homeWidget) : "";
    return widgetId && getWidgetById(widgetId) ? widgetId : "game-mode";
  }

  // A panel that belongs to one game's Profile is not replaced when a different game is detected.
  function isOtherGameHomePanel(widgetId, targetWidgetId) {
    return widgetId !== targetWidgetId && widgetId !== "game-mode" && gameProfiles().some(function (profile) {
      return profile.homeWidget === widgetId && gameRuleValues(profile).some(function (rule) { return Boolean(rule.value); });
    });
  }

  function clearPendingGameFaceAutoOpen() {
    window.clearTimeout(pendingGameFaceTimerId);
    pendingGameFaceTimerId = 0;
    pendingGameFaceAutoOpenId = "";
  }

  function markDashboardInteractionActive() {
    dashboardInteractionActive = true;
    window.clearTimeout(dashboardInteractionTimerId);
  }

  function markDashboardInteractionIdleSoon() {
    window.clearTimeout(dashboardInteractionTimerId);
    dashboardInteractionTimerId = window.setTimeout(function () {
      dashboardInteractionActive = false;
      maybeOpenPendingGameFace();
    }, 180);
  }

  function isDashboardBusyForGameFaceAutoOpen() {
    return dashboardInteractionActive || modeActivationPending || primaryDestination === "settings" || isTouchLockEnabled()
      || isDrawerOpen(quickDrawerNode);
  }

  function openGameFaceForActiveId(activeId) {
    var targetWidgetId = gameHomeWidgetId(gameActivity);
    var profile = profileForGame(gameForAutoOpen(gameActivity));
    if (!activeId
      || !isGameFaceAutoOpenEnabled()
      || gameFaceSuppressedGameId === activeId
      || gameFaceAutoOpenedGameId === activeId
      || currentWidgetId === "setup"
      || isOtherGameHomePanel(currentWidgetId, targetWidgetId)) {
      return false;
    }

    if (currentWidgetId === targetWidgetId) {
      gameFaceAutoOpenedGameId = activeId;
      clearPendingGameFaceAutoOpen();
      return true;
    }

    gameFacePreviousWidgetId = currentWidgetId || getFallbackPrimaryWidget();
    gameFaceAutoOpenedGameId = activeId;
    gameFaceOpenedWidgetId = targetWidgetId;
    clearPendingGameFaceAutoOpen();
    selectWidget(targetWidgetId, false);
    showTouchFeedback(profile && profile.name ? profile.name + " profile" : "Game focus");
    return true;
  }

  function schedulePendingGameFaceAutoOpen(activeId) {
    if (!activeId) {
      clearPendingGameFaceAutoOpen();
      return;
    }

    pendingGameFaceAutoOpenId = activeId;
    window.clearTimeout(pendingGameFaceTimerId);
    pendingGameFaceTimerId = window.setTimeout(maybeOpenPendingGameFace, 260);
  }

  function maybeOpenPendingGameFace() {
    var activeId;

    if (!pendingGameFaceAutoOpenId) {
      return;
    }

    activeId = activeGameIdFromPayload(gameActivity);
    if (!gameActivity || !gameActivity.active || !activeId || activeId !== pendingGameFaceAutoOpenId) {
      clearPendingGameFaceAutoOpen();
      return;
    }

    if (gameFaceSuppressedGameId === activeId
      || gameFaceAutoOpenedGameId === activeId
      || !isGameFaceAutoOpenEnabled()
      || currentWidgetId === "setup"
      || isOtherGameHomePanel(currentWidgetId, gameHomeWidgetId(gameActivity))) {
      clearPendingGameFaceAutoOpen();
      return;
    }

    if (isDashboardBusyForGameFaceAutoOpen()) {
      if (dashboardInteractionActive) {
        schedulePendingGameFaceAutoOpen(activeId);
      }
      return;
    }

    openGameFaceForActiveId(activeId);
  }

  function restorePreGamePerformanceBudget() {
    var previousBudget = normalizeChoice(getSetting("preGameBudget"), "", ["balanced", "battery", "max"]);
    if (!previousBudget || getPerformanceBudget() !== "game") {
      return;
    }

    saveDashboardSettings({
      performanceBudget: previousBudget,
      preGameBudget: ""
    });
  }

  function clearTransientGameTheme() {
    if (!hasValue("gameModeGame") && !hasValue("gameModeThemeId") && !hasValue("gameModeAccent") && !hasValue("gameModeSecondary") && !hasValue("gameModeMood")) {
      return;
    }
    saveDashboardSettings({
      gameModeGame: "",
      gameModeThemeId: "",
      gameModeAccent: "",
      gameModeSecondary: "",
      gameModeMood: ""
    });
  }

  // The play log (js/play-log.js): which game is running and for how long, kept on this device.
  // It feeds the session chip in the header and the welcome shown when a game starts.
  var playLog = window.AuxoraPlayLog ? window.AuxoraPlayLog.load(window.localStorage) : null;
  var playLogSavedAt = 0;
  // Whatever was counted since the last write is kept when the page goes away.
  window.addEventListener("pagehide", function () {
    if (playLog && playLog.current && window.AuxoraPlayLog) { window.AuxoraPlayLog.save(window.localStorage, playLog); }
  });
  var playChipTimer = 0;
  var arrivalTimer = 0;
  var arrivalLines = {
    "scene-wow-forever": "The road is waiting.",
    "scene-battlefield": "Boots on the ground.",
    "scene-fable": "Every choice tells a tale."
  };

  function renderPlayChip() {
    var chip = document.getElementById("dashboard-play-chip");
    var stats = playLog && playLog.current ? window.AuxoraPlayLog.summary(playLog, playLog.current.key, Date.now()) : null;
    if (!chip) {
      return;
    }
    // The page says when a game is running, so background drawing can stop for it.
    document.body.toggleAttribute("data-game-running", !!stats);
    chip.hidden = !stats;
    if (!stats) {
      window.clearInterval(playChipTimer);
      playChipTimer = 0;
      return;
    }
    if (document.hidden) {
      return;
    }
    var nameNode = document.getElementById("dashboard-play-chip-name");
    var label = stats.name + ", this session " + window.AuxoraPlayLog.formatDuration(stats.sessionMs)
      + ", today " + window.AuxoraPlayLog.formatDuration(stats.todayMs) + ". Open its panel.";
    if (nameNode.textContent !== stats.name) { nameNode.textContent = stats.name; }
    document.getElementById("dashboard-play-chip-clock").textContent = window.AuxoraPlayLog.formatClock(stats.sessionMs);
    // The label changes once a minute; writing it every second would be work for nothing.
    if (chip.getAttribute("aria-label") !== label) { chip.setAttribute("aria-label", label); }
    if (!playChipTimer) {
      playChipTimer = window.setInterval(renderPlayChip, 1000);
    }
  }

  // Claude Code sessions on this PC, as their own hooks report them to the host. The chip in
  // the header shows the one that matters most: flashing while a session waits on a decision.
  var claudeWatch = { payload: null, seenKey: "", shownKey: "", announced: "", finished: "", misses: 0, timer: 0 };

  function renderClaudeChip() {
    var chip = document.getElementById("dashboard-claude-chip");
    var shown = chip && window.AuxoraClaudeWatch ? window.AuxoraClaudeWatch.view(claudeWatch.payload, claudeWatch.seenKey) : null;
    if (!chip) {
      return;
    }
    claudeWatch.shownKey = shown ? shown.key : "";
    chip.hidden = !shown;
    if (!shown) {
      chip.removeAttribute("data-state");
      claudeWatch.announced = "";
      return;
    }
    var title = document.getElementById("dashboard-claude-chip-title");
    var detail = document.getElementById("dashboard-claude-chip-detail");
    if (chip.getAttribute("data-state") !== shown.state) { chip.setAttribute("data-state", shown.state); }
    chip.toggleAttribute("data-flash", shown.flash);
    chip.toggleAttribute("data-quiet", shown.quiet);
    // A screen reader hears a wait or a finish once, not the chip's text changing with every
    // step. Compared by session, so a second session saying the same words is said too; the
    // line is emptied first because a status line set to the text it already holds says nothing.
    var announce = document.getElementById("dashboard-claude-announce");
    if (announce && shown.announceKey !== claudeWatch.announced) {
      claudeWatch.announced = shown.announceKey;
      announce.textContent = "";
      if (shown.announce) {
        var words = shown.announce;
        window.setTimeout(function () { announce.textContent = words; }, 60);
      }
    }
    // The glow starts when the chip becomes "done" or "asked". When a different session's finish
    // or question takes its place the state does not change, so the glow is switched to its
    // twin to start again.
    if ((shown.state === "done" || shown.state === "asked") && shown.key !== claudeWatch.finished) {
      claudeWatch.finished = shown.key;
      chip.setAttribute("data-glow", chip.getAttribute("data-glow") === "a" ? "b" : "a");
    }
    if (title.textContent !== shown.title) { title.textContent = shown.title; }
    if (detail.textContent !== shown.detail) { detail.textContent = shown.detail; }
    if (chip.getAttribute("aria-label") !== shown.label) { chip.setAttribute("aria-label", shown.label); }
  }

  // Asked every few seconds while a session is live and seldom otherwise; not at all while the
  // dashboard is hidden or the host cannot be reached.
  function pollClaudeWatch() {
    var again = function () {
      window.clearTimeout(claudeWatch.timer);
      claudeWatch.timer = window.setTimeout(pollClaudeWatch, window.AuxoraClaudeWatch.nextPollMs(claudeWatch.payload));
    };
    if (!window.AuxoraClaudeWatch) {
      return;
    }
    if (document.hidden || bridgeReachable !== true) {
      // Nothing to ask yet; look again shortly, so the chip is not late once the host answers.
      window.clearTimeout(claudeWatch.timer);
      claudeWatch.timer = window.setTimeout(pollClaudeWatch, 5000);
      return;
    }
    fetchJson(buildUrl(bridgeOrigin, "/api/claude-code"), 4000).then(function (payload) {
      claudeWatch.misses = 0;
      claudeWatch.payload = payload;
      renderClaudeChip();
    }, function () {
      claudeWatch.misses += 1;
      if (claudeWatch.misses >= 2 && claudeWatch.payload) {
        claudeWatch.payload = null;
        renderClaudeChip();
      }
    }).then(again);
  }

  // The game's cover beside the welcome, when Steam keeps one on this PC. The card widens for it
  // only once the picture has loaded; a game without one gets the card as it was.
  function showArrivalCover(banner, url) {
    var cover = document.getElementById("dashboard-arrival-cover");
    if (!cover) {
      return;
    }
    banner.classList.remove("has-cover");
    if (!cover.dataset.ready) {
      cover.dataset.ready = "true";
      cover.addEventListener("load", function () {
        if (cover.getAttribute("src")) { banner.classList.add("has-cover"); }
      });
      cover.addEventListener("error", function () {
        window.AuxoraPlayLog.coverMissing(cover.getAttribute("src"));
        banner.classList.remove("has-cover");
      });
    }
    if (url && cover.getAttribute("src") === url && cover.complete && cover.naturalWidth > 0) {
      // The same game again: the picture is already there.
      banner.classList.add("has-cover");
    } else if (url) {
      cover.setAttribute("src", url);
    } else {
      cover.removeAttribute("src");
    }
  }

  // A short welcome when a game starts: its name, a line for its Profile, and the player's history with it.
  function showArrival(game, stats, key) {
    var banner = document.getElementById("dashboard-arrival");
    var profile = profileForGame(game);
    if (!banner) {
      return;
    }
    showArrivalCover(banner, window.AuxoraPlayLog.coverUrl(key));
    document.getElementById("dashboard-arrival-name").textContent = stats ? stats.name : "Game";
    document.getElementById("dashboard-arrival-line").textContent = (profile && arrivalLines[profile.id]) || "Game on.";
    document.getElementById("dashboard-arrival-history").textContent = window.AuxoraPlayLog.historyLine(stats);
    banner.hidden = false;
    // Restart the entrance each time.
    banner.classList.remove("is-showing");
    void banner.offsetWidth;
    banner.classList.add("is-showing");
    window.clearTimeout(arrivalTimer);
    arrivalTimer = window.setTimeout(function () {
      banner.hidden = true;
      banner.classList.remove("is-showing");
    }, 6500);
  }

  function trackPlay(payload) {
    if (!playLog) {
      return;
    }
    var api = window.AuxoraPlayLog;
    var now = Date.now();
    var game = gameForAutoOpen(payload);
    var key = game ? String(game.gameKey || game.id || game.name || "") : "";
    if (key) {
      var began = api.seen(playLog, { key: key, name: game.name || "Game" }, now);
      // Written when a session starts and then at most once a minute, not on every reading.
      if (began || now - playLogSavedAt >= 60000) {
        api.save(window.localStorage, playLog);
        playLogSavedAt = now;
      }
      if (began) {
        showArrival(game, api.summary(playLog, key, now), key);
      }
    } else if (playLog.current && payload && payload.active === false && payload.supported !== false && !payload.stale
      && (payload.status === "idle" || payload.status === "ended")) {
      // Only a clear "no game" ends the session; a failed read does not.
      api.end(playLog, now);
      api.save(window.localStorage, playLog);
      playLogSavedAt = now;
    }
    renderPlayChip();
  }

  function handleGameActivity(payload) {
    var activeGame;
    var activeId;
    var processId;
    var startedAt;
    var newProcess;

    gameActivity = payload || null;
    trackPlay(gameActivity);
    activeGame = gameForAutoOpen(gameActivity);
    activeId = activeGameIdFromPayload(gameActivity);

    if (!activeGame || !activeId) {
      // Transport failures and native detection errors do not end a play session.
      if (payload && payload.active === false && payload.supported !== false && !payload.stale
        && (payload.status === "idle" || payload.status === "ended")) {
        restorePreGamePerformanceBudget();
        clearTransientGameTheme();
        // Return to the panel that was showing before the game, unless the user has moved on.
        if (gameFaceOpenedWidgetId && currentWidgetId === gameFaceOpenedWidgetId && !isDashboardBusyForGameFaceAutoOpen()) {
          selectWidget(gameFacePreviousWidgetId || getFallbackPrimaryWidget(), false);
        }
        gameFaceOpenedWidgetId = "";
        gameFaceLastActiveId = "";
        gameFaceLastProcessId = 0;
        gameFaceLastStartedAt = 0;
        gameFaceAutoOpenedGameId = "";
        gameFaceSuppressedGameId = "";
      }
      clearPendingGameFaceAutoOpen();
      renderDashboardChromeState();
      return;
    }

    processId = Number.isSafeInteger(activeGame.processId) && activeGame.processId > 0 ? activeGame.processId : 0;
    startedAt = typeof activeGame.startedAt === "string" ? Date.parse(activeGame.startedAt) : 0;
    startedAt = Number.isFinite(startedAt) && startedAt > 0 ? startedAt : 0;
    newProcess = (processId && gameFaceLastProcessId && processId !== gameFaceLastProcessId)
      || (startedAt && gameFaceLastStartedAt && startedAt !== gameFaceLastStartedAt);
    if (activeId !== gameFaceLastActiveId || newProcess) {
      gameFaceLastActiveId = activeId;
      gameFaceLastProcessId = 0;
      gameFaceLastStartedAt = 0;
      gameFaceAutoOpenedGameId = "";
      gameFaceSuppressedGameId = "";
      gameFaceOpenedWidgetId = "";
      clearPendingGameFaceAutoOpen();
    }
    // Missing process metadata during a poll does not erase the known launch.
    gameFaceLastProcessId = processId || gameFaceLastProcessId;
    gameFaceLastStartedAt = startedAt || gameFaceLastStartedAt;

    applyDashboardPresentation();

    if (!isGameFaceAutoOpenEnabled()
      || gameFaceSuppressedGameId === activeId
      || gameFaceAutoOpenedGameId === activeId
      || currentWidgetId === "setup"
      || isOtherGameHomePanel(currentWidgetId, gameHomeWidgetId(gameActivity))) {
      clearPendingGameFaceAutoOpen();
      renderDashboardChromeState();
      return;
    }

    if (currentWidgetId === gameHomeWidgetId(gameActivity)) {
      gameFaceAutoOpenedGameId = activeId;
      clearPendingGameFaceAutoOpen();
      renderDashboardChromeState();
      return;
    }

    if (isDashboardBusyForGameFaceAutoOpen()) {
      schedulePendingGameFaceAutoOpen(activeId);
      renderDashboardChromeState();
      return;
    }

    openGameFaceForActiveId(activeId);
    renderDashboardChromeState();
  }

  function refreshGameActivity() {
    if (bridgeReachable !== true || isLocalBridgeBlockedByPageOrigin()) {
      return Promise.resolve();
    }

    return fetchGameActivity().then(function (payload) {
      handleGameActivity(payload);
      evaluateSceneContext(payload);
    }, function () {
      handleGameActivity(null);
    });
  }

  function evaluateSceneContext(activityPayload) {
    if (!activityPayload || activityPayload.supported === false || activityPayload.stale
      || activityPayload.status === "error" || activityPayload.status === "unavailable") {
      return;
    }
    var now = Date.now();
    var activeGame = gameForAutoOpen(activityPayload);
    var evaluatedGame = activeGame ? String(activeGame.gameKey || activeGame.id || activeGame.name || "game") : "";
    // A game starting, stopping or changing is evaluated at once; otherwise at most every 20 seconds.
    if (evaluatedGame === lastSceneEvaluationGame && now - lastSceneEvaluationAt < 20000) {
      return;
    }
    lastSceneEvaluationAt = now;
    lastSceneEvaluationGame = evaluatedGame;
    return fetchJson(buildUrl(bridgeOrigin, "/api/media"), 2600).catch(function () { return {}; }).then(function (media) {
      lastSceneMediaPlaying = Boolean(media && (media.playing || String(media.playbackStatus || media.status || "").toLowerCase() === "playing"));
      return postJson(buildUrl(bridgeOrigin, "/api/scenes/evaluate"), sceneContext(activeGame), 5000);
    }).then(function (payload) {
      var previousId = bridgeConfig.scenes && bridgeConfig.scenes.activeSceneId;
      bridgeConfig.scenes = payload;
      if (payload.activeSceneId && payload.activeSceneId !== previousId) {
        applyScenePresentation(payload.activeScene);
        renderQuickDrawer();
        showTouchFeedback((payload.activeScene && payload.activeScene.name ? payload.activeScene.name : "Default") + " profile");
      }
    }).catch(function (error) {
      console.warn("Scene evaluation failed", error);
    });
  }

  // What the PC is doing, as the host's Profile rules see it. Media is as of the last evaluation.
  function sceneContext(activeGame) {
    return {
      activeGame: activeGame ? (activeGame.name || activeGame.processName || activeGame.id || "Game") : "",
      activeGameKey: activeGame ? String(activeGame.gameKey || "") : "",
      foregroundProcess: activeGame ? (activeGame.processName || "") : "",
      mediaPlaying: lastSceneMediaPlaying,
      sampledAt: new Date().toISOString()
    };
  }

  function scheduleGameActivityLoop() {
    window.setTimeout(function () {
      refreshGameActivity().then(function () {
        scheduleGameActivityLoop();
      }, function () {
        scheduleGameActivityLoop();
      });
    }, getGameActivityRefreshInterval());
  }

  function shouldSuppressNowStrip() {
    return currentWidgetId === "audio"
      || currentWidgetId === "quick-actions"
      || currentWidgetId === "shortcuts"
      || currentWidgetId === "game-mode";
  }

  function setNowStrip(targetWidget, label, title, detail) {
    if (!nowStripNode) {
      return;
    }

    var nextTarget = targetWidget || "";
    var nextLabel = label || "Now";
    var nextTitle = title || "Ready";
    var nextDetail = detail || "";
    var nextPin = nowStripMode === "pinned" ? "Auto" : "Keep";
    var nextSignature = [nextTarget, nextLabel, nextTitle, nextDetail, nextPin].join("\u001f");
    if (nowStripRenderSignature === nextSignature && !nowStripNode.classList.contains("is-hidden")) {
      return;
    }

    nowStripRenderSignature = nextSignature;
    nowStripNode.dataset.targetWidget = nextTarget;
    var labelNode = nowStripNode.querySelector(".dashboard-now-strip__label");
    var titleNode = nowStripNode.querySelector("strong");
    var detailNode = nowStripNode.querySelector("small");
    var pinNode = nowStripNode.querySelector("[data-now-strip-action='pin']");
    if (labelNode) { labelNode.textContent = nextLabel; }
    if (titleNode) { titleNode.textContent = nextTitle; }
    if (detailNode) { detailNode.textContent = nextDetail; }
    if (pinNode) { pinNode.textContent = nextPin; }
    nowStripNode.classList.remove("is-hidden");
  }

  function hideNowStrip() {
    if (nowStripNode) {
      nowStripRenderSignature = "";
      nowStripNode.classList.add("is-hidden");
      nowStripNode.dataset.targetWidget = "";
    }
  }

  function setNowStripMode(mode) {
    nowStripMode = ["auto", "pinned", "hidden"].indexOf(mode) === -1 ? "auto" : mode;
    try {
      window.localStorage.setItem(nowStripModeStorageKey, nowStripMode);
    } catch (error) {
      console.warn("Unable to persist media strip preference", error);
    }
    updateNowPlayingStrip();
  }

  function findAudioDeviceName(payload) {
    var devices = Array.isArray(payload && payload.devices) ? payload.devices : [];
    var defaultId = payload && payload.defaultDeviceId ? String(payload.defaultDeviceId) : "";
    var device = devices.filter(function (entry) {
      return entry && ((defaultId && String(entry.id || "") === defaultId) || entry.isDefault);
    })[0] || devices[0] || {};
    return text(device.name || payload && payload.defaultDeviceName, "System audio");
  }

  function updateNowPlayingStrip() {
    var activeGame = gameActivity && gameActivity.active && gameActivity.activeGame ? gameActivity.activeGame : null;
    if (!nowStripNode || nowStripMode === "hidden" || bridgeReachable === false || isLocalBridgeBlockedByPageOrigin() || shouldSuppressNowStrip()) {
      hideNowStrip();
      return;
    }

    if (activeGame && currentWidgetId !== "game-mode") {
      setNowStrip(
        "game-mode",
        "Game",
        text(activeGame.name, "Game running"),
        text(activeGame.platform, text(activeGame.source, "Active now"))
      );
      return;
    }

    fetchJson(buildUrl(bridgeOrigin, "/api/media"), 2600).then(function (payload) {
      var title = text(payload && payload.title, "");
      var artist = text(payload && payload.artist, "");
      var status = text(payload && payload.playbackStatus, text(payload && payload.status, ""));
      if ((title || artist) && status.toLowerCase() === "playing") {
        setNowStrip(
          "audio",
          status && status !== "idle" ? status.replace(/-/g, " ") : "Media controls",
          title || artist,
          artist && title ? artist : text(payload && payload.message, "Media controls ready")
        );
        return;
      }

      if (nowStripMode !== "pinned") {
        hideNowStrip();
        return null;
      }

      throw new Error("No active media");
    }).catch(function () {
      if (nowStripMode !== "pinned") {
        hideNowStrip();
        return null;
      }
      return fetchJson(buildUrl(bridgeOrigin, "/api/audio"), 2600).then(function (payload) {
        var parsedVolume = Number(payload && payload.masterVolume);
        var volume = Number.isFinite(parsedVolume) ? parsedVolume : null;
        var muted = Boolean(payload && payload.muted);
        var volumeText = muted ? "Muted" : (volume == null ? "Ready" : Math.round(volume) + "%");
        setNowStrip("audio", "Audio", findAudioDeviceName(payload), volumeText);
      }, function () {
        hideNowStrip();
      });
    });
  }

  function initNowPlayingStrip() {
    if (!nowStripNode) {
      return;
    }

    nowStripNode.addEventListener("click", function (event) {
      var actionNode = event.target && event.target.closest ? event.target.closest("[data-now-strip-action]") : null;
      var action = actionNode && actionNode.getAttribute("data-now-strip-action");
      if (action === "dismiss") {
        setNowStripMode("hidden");
        showTouchFeedback("Media strip hidden");
        return;
      }
      if (action === "pin") {
        setNowStripMode(nowStripMode === "pinned" ? "auto" : "pinned");
        showTouchFeedback(nowStripMode === "pinned" ? "Media strip kept visible" : "Media strip automatic");
        return;
      }
      if (action !== "open") {
        return;
      }
      var targetWidget = nowStripNode.dataset.targetWidget || "";
      if (targetWidget) {
        selectWidget(targetWidget, true);
        showTouchFeedback(targetWidget === "game-mode" ? "Game Mode opened" : "Audio & Media opened");
      }
    });

    scheduleNowPlayingStripLoop();
  }

  function scheduleNowPlayingStripLoop() {
    window.clearTimeout(nowStripTimerId);
    updateNowPlayingStrip();
    nowStripTimerId = window.setTimeout(scheduleNowPlayingStripLoop, getNowStripRefreshInterval());
  }

  function normalizeLauncherDockEntries(payload) {
    return (Array.isArray(payload && payload.entries) ? payload.entries : []).map(function (entry) {
      return {
        id: text(entry && entry.id, ""),
        displayName: text(entry && entry.displayName, "App"),
        iconUrl: text(entry && entry.iconUrl, ""),
        tileLabel: text(entry && entry.tileLabel, "?"),
        source: text(entry && entry.source, ""),
        executablePath: text(entry && entry.executablePath, ""),
        arguments: text(entry && entry.arguments, "")
      };
    }).filter(function (entry) {
      return entry.id !== "";
    });
  }

  function launcherDockTargetLabel(entry) {
    var target = text(entry && entry.executablePath, "");
    var normalized;
    var parts;
    if (!target) {
      return text(entry && entry.source, "Recent app");
    }

    if (/^shell:AppsFolder\\/i.test(target)) {
      return "Windows app";
    }

    normalized = target.replace(/\\/g, "/");
    parts = normalized.split("/").filter(Boolean);
    return parts.length ? parts[parts.length - 1] : target;
  }

  function shouldShowLauncherDock() {
    return Boolean(
      launcherDockNode
      && bridgeReachable !== false
      && !isLocalBridgeBlockedByPageOrigin()
      && bridgeCapabilities.launchers === true
      && currentWidgetId === "home"
      && launcherDockEntries.length > 0
    );
  }

  function setLauncherDockVisible(visible) {
    if (!launcherDockNode) {
      return;
    }

    launcherDockNode.classList.toggle("is-hidden", !visible);
    document.body.classList.toggle("dashboard-native-page--launcher-dock", visible);
    document.body.classList.toggle("dashboard-native-page--launcher-dock-expanded", visible && launcherDockExpanded);
    if (!visible) {
      launcherDockNode.classList.remove("is-expanded");
    }
  }

  function hideLauncherDock() {
    setLauncherDockVisible(false);
  }

  function renderLauncherDock() {
    var visibleEntries;
    var hasMore;
    var renderKey;
    if (!launcherDockNode || !shouldShowLauncherDock()) {
      hideLauncherDock();
      return;
    }

    if (launcherDockEntries.length <= 8) {
      launcherDockExpanded = false;
    }

    visibleEntries = launcherDockEntries.slice(0, launcherDockExpanded ? 24 : 8);
    hasMore = launcherDockEntries.length > 8;
    renderKey = JSON.stringify({
      expanded: launcherDockExpanded,
      launching: launcherDockLaunchingId,
      entries: visibleEntries
    });
    if (renderKey === launcherDockRenderKey) {
      setLauncherDockVisible(true);
      return;
    }

    launcherDockRenderKey = renderKey;
    launcherDockNode.classList.toggle("is-expanded", launcherDockExpanded);
    patchDashboardDom(launcherDockNode, '' +
      '<div class="dashboard-launcher-dock__head">' +
        '<span>Recent apps</span>' +
        '<strong>' + escapeHtml(String(launcherDockEntries.length)) + '</strong>' +
      '</div>' +
      '<div class="dashboard-launcher-dock__apps">' + visibleEntries.map(function (entry) {
        var launching = launcherDockLaunchingId === entry.id;
        var detail = entry.source ? entry.source + " · " + launcherDockTargetLabel(entry) : launcherDockTargetLabel(entry);
        return '' +
          '<button class="dashboard-launcher-dock__app" type="button" data-launcher-dock-id="' + escapeHtml(entry.id) + '" title="' + escapeHtml(entry.displayName + " - " + detail) + '"' + (launching ? " disabled" : "") + '>' +
            '<span class="dashboard-launcher-dock__icon">' + (entry.iconUrl
              ? '<img src="' + escapeHtml(entry.iconUrl) + '" alt="">'
              : '<span>' + escapeHtml(entry.tileLabel) + '</span>') + '</span>' +
            '<span class="dashboard-launcher-dock__copy">' +
              '<strong>' + escapeHtml(entry.displayName) + '</strong>' +
              '<small>' + escapeHtml(launching ? "Opening" : detail) + '</small>' +
            '</span>' +
          '</button>';
      }).join("") + '</div>' +
      (hasMore
        ? '<button class="dashboard-launcher-dock__more" type="button" data-launcher-dock-action="toggle-expanded" aria-expanded="' + (launcherDockExpanded ? "true" : "false") + '">' + (launcherDockExpanded ? "Show fewer" : "Show all") + '</button>'
        : ''));
    setLauncherDockVisible(true);
  }

  function refreshLauncherDock() {
    if (!launcherDockNode || currentWidgetId !== "home" || bridgeReachable === false || isLocalBridgeBlockedByPageOrigin()) {
      hideLauncherDock();
      return Promise.resolve();
    }

    return fetchLaunchers().then(function (payload) {
      var nextEntries = normalizeLauncherDockEntries(payload);
      var nextKey = JSON.stringify(nextEntries);
      if (nextKey !== launcherDockSnapshotKey) {
        launcherDockEntries = nextEntries;
        launcherDockSnapshotKey = nextKey;
        launcherDockRenderKey = "";
      }
      renderLauncherDock();
    }, function () {
      launcherDockEntries = [];
      launcherDockSnapshotKey = "";
      launcherDockRenderKey = "";
      hideLauncherDock();
    });
  }

  function launchDockApp(entryId) {
    if (!entryId || launcherDockLaunchingId) {
      return;
    }

    launcherDockLaunchingId = entryId;
    renderLauncherDock();
    postJson(buildUrl(bridgeOrigin, "/api/launchers/launch"), {
      id: entryId
    }, 8000).then(function (payload) {
      launcherDockLaunchingId = "";
      showTouchFeedback(text(payload && payload.message, "App opened"));
      return refreshLauncherDock();
    }, function (error) {
      launcherDockLaunchingId = "";
      renderLauncherDock();
      showTouchFeedback(error && error.message ? error.message : "Launch failed");
    });
  }

  function initLauncherDock() {
    if (!launcherDockNode) {
      return;
    }

    launcherDockNode.addEventListener("click", function (event) {
      var target = event.target && event.target.closest
        ? event.target.closest("[data-launcher-dock-id],[data-launcher-dock-action]")
        : null;
      if (!target) {
        return;
      }

      if (target.getAttribute("data-launcher-dock-action") === "toggle-expanded") {
        launcherDockExpanded = !launcherDockExpanded;
        renderLauncherDock();
        showTouchFeedback(launcherDockExpanded ? "Showing recent apps" : "Showing top apps");
        return;
      }

      launchDockApp(target.getAttribute("data-launcher-dock-id") || "");
    });

    scheduleLauncherDockLoop();
  }

  function scheduleLauncherDockLoop() {
    window.clearTimeout(launcherDockTimerId);
    refreshLauncherDock().then(function () {
      launcherDockTimerId = window.setTimeout(scheduleLauncherDockLoop, getLauncherDockRefreshInterval());
    }, function () {
      launcherDockTimerId = window.setTimeout(scheduleLauncherDockLoop, getLauncherDockRefreshInterval());
    });
  }

  function readStoredSettings() {
    try {
      var raw = window.localStorage.getItem(settingsStorageKey);
      return raw ? JSON.parse(raw) : {};
    } catch (error) {
      console.warn("Unable to read stored dashboard settings", error);
      return {};
    }
  }

  function readStoredWidget(storageKey) {
    try {
      return window.localStorage.getItem(storageKey) || "";
    } catch (error) {
      return "";
    }
  }

  function readDestinationPanels() {
    try {
      var parsed = JSON.parse(window.localStorage.getItem(destinationPanelsStorageKey) || "{}");
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) { return {}; }
      var panels = Object.assign(Object.create(null), parsed);
      var legacySection = navigation.sectionForWidget(panels.library);
      if (legacySection && !Object.prototype.hasOwnProperty.call(panels, legacySection)) {
        panels[legacySection] = panels.library;
      }
      return panels;
    } catch (error) {
      return {};
    }
  }

  function persistDestinationPanel(destination, widgetId) {
    destinationPanels[destination] = widgetId;
    try {
      window.localStorage.setItem(destinationPanelsStorageKey, JSON.stringify(destinationPanels));
    } catch (error) {
      console.warn("Unable to persist destination panel", error);
    }
  }

  function persistSettings() {
    try {
      window.localStorage.setItem(settingsStorageKey, JSON.stringify(dashboardSettings));
    } catch (error) {
      console.warn("Unable to persist dashboard settings", error);
    }
  }

  function migrateThemeSettings(settings, forceLegacyAccent) {
    var migrated = Object.assign({}, settings || {});
    var legacyVersion = String(migrated.themeSchemaVersion || "") !== "2" || forceLegacyAccent === true;
    var legacyAccent = parseHexColor(migrated.accentColor);
    var customAccent = parseHexColor(migrated.customAccentColor);
    var oldPresetAccents = ["#00e0ff", "#7a5cff", "#ff4d8d", "#44f0c2"];

    migrated.themeId = normalizeThemeId(migrated.themeId);
    migrated.themeVariant = normalizeThemeVariantPreference(migrated.themeVariant);

    if (legacyVersion) {
      if (legacyAccent && oldPresetAccents.indexOf(legacyAccent) === -1) {
        migrated.accentMode = "custom";
        migrated.customAccentColor = legacyAccent;
      } else if (normalizeAccentMode(migrated.accentMode) === "custom" && customAccent) {
        migrated.accentMode = "custom";
        migrated.customAccentColor = customAccent;
      } else {
        migrated.accentMode = "preset";
        migrated.customAccentColor = "";
      }
    } else if (normalizeAccentMode(migrated.accentMode) === "custom" && customAccent) {
      migrated.accentMode = "custom";
      migrated.customAccentColor = customAccent;
    } else {
      migrated.accentMode = "preset";
      migrated.customAccentColor = "";
    }

    migrated.accentColor = "";
    migrated.themeSchemaVersion = "2";
    return migrated;
  }

  function getDefaultSettingValue(key) {
    if (params.has(key) && params.get(key) !== "") {
      return params.get(key);
    }
    return defaultSettings[key] == null ? "" : defaultSettings[key];
  }

  function buildInitialSettings() {
    storedSettings = readStoredSettings();
    hadExplicitStoredThemeSelection = Object.prototype.hasOwnProperty.call(storedSettings, "themeId")
      || Object.prototype.hasOwnProperty.call(storedSettings, "accentMode")
      || Object.prototype.hasOwnProperty.call(storedSettings, "customAccentColor");
    storedSettings = migrateThemeSettings(storedSettings, false);
    try {
      window.localStorage.setItem(settingsStorageKey, JSON.stringify(storedSettings));
    } catch (error) {
      console.warn("Unable to persist migrated dashboard theme settings", error);
    }
    var merged = Object.assign({}, defaultSettings, storedSettings);

    Object.keys(defaultSettings).forEach(function (key) {
      merged[key] = params.has(key) && params.get(key) !== "" ? params.get(key) : (merged[key] == null ? defaultSettings[key] : merged[key]);
    });

    return migrateThemeSettings(merged, params.has("accentColor"));
  }

  function reloadDashboardSettings() {
    dashboardSettings = buildInitialSettings();
    syncSettingsFromBridgeConfig();
    applyDashboardPresentation();
  }

  function syncSettingsFromBridgeConfig() {
    if (!bridgeConfig) {
      return;
    }

    if (bridgeConfig.weather && !Object.prototype.hasOwnProperty.call(storedSettings, "city")) {
      dashboardSettings.city = bridgeConfig.weather.city || defaultSettings.city;
    }

    if (bridgeConfig.weather && !Object.prototype.hasOwnProperty.call(storedSettings, "units")) {
      dashboardSettings.units = bridgeConfig.weather.units || defaultSettings.units;
    }

    if (!bridgeConfig.dashboard) {
      return;
    }

    var effectiveReleaseChannel = normalizeReleaseChannelForVersion(
      dashboardSettings.updateChannel || dashboardSettings.releaseChannel || bridgeConfig.dashboard.releaseChannel,
      bridgeApp.version
    );
    bridgeConfig.dashboard.releaseChannel = effectiveReleaseChannel;
    dashboardSettings.releaseChannel = effectiveReleaseChannel;
    dashboardSettings.updateChannel = effectiveReleaseChannel;
    storedSettings.releaseChannel = effectiveReleaseChannel;
    storedSettings.updateChannel = effectiveReleaseChannel;

    [
      "performanceBudget",
      "themeReadability",
      "releaseChannel",
      "animationIntensity",
      "dashboardOpacity"
    ].forEach(function (key) {
      if (!Object.prototype.hasOwnProperty.call(storedSettings, key) && bridgeConfig.dashboard[key] != null) {
        dashboardSettings[key] = String(bridgeConfig.dashboard[key] || defaultSettings[key]);
      }
    });

    if (!Object.prototype.hasOwnProperty.call(storedSettings, "updateChannel") && bridgeConfig.dashboard.releaseChannel) {
      dashboardSettings.updateChannel = String(bridgeConfig.dashboard.releaseChannel || defaultSettings.updateChannel);
    }

    if (!Object.prototype.hasOwnProperty.call(storedSettings, "gameModeAutoTune")) {
      dashboardSettings.gameModeAutoTune = bridgeConfig.dashboard.gameModeAutoTune === false ? "0" : "1";
    }

    if (!hadExplicitStoredThemeSelection && bridgeConfig.dashboard.themeId) {
      var nativeTheme = migrateThemeSettings({
        themeSchemaVersion: "2",
        themeId: bridgeConfig.dashboard.themeId,
        accentMode: bridgeConfig.dashboard.accentMode,
        customAccentColor: bridgeConfig.dashboard.customAccentColor,
        themeVariant: bridgeConfig.dashboard.themeVariant
      }, false);
      ["themeSchemaVersion", "themeId", "accentMode", "customAccentColor", "accentColor", "themeVariant"].forEach(function (key) {
        dashboardSettings[key] = nativeTheme[key];
        storedSettings[key] = nativeTheme[key];
      });
      persistSettings();
    }
  }

  function applyWeatherDefaultsFromBridgeConfig() {
    if (!bridgeConfig || !bridgeConfig.weather) {
      return;
    }

    dashboardSettings.city = bridgeConfig.weather.city || defaultSettings.city;
    dashboardSettings.units = bridgeConfig.weather.units || defaultSettings.units;
    storedSettings.city = dashboardSettings.city;
    storedSettings.units = dashboardSettings.units;
    persistSettings();
  }

  function getActiveModeId() {
    return String((bridgeConfig.scenes && bridgeConfig.scenes.activeSceneId) || dashboardSettings.profileId || "scene-work");
  }

  function readModeLayouts() {
    try {
      var parsed = JSON.parse(String(dashboardSettings.modeLayouts || "{}"));
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch (error) {
      return {};
    }
  }

  var modeLayoutSettingKeys = ["layoutOrder", "pinnedWidgets", "hiddenWidgets", "cardSizes"];

  function modeLayoutSeed(source) {
    var settings = source || {};
    var seed = {};
    modeLayoutSettingKeys.forEach(function (key) {
      var value = Object.prototype.hasOwnProperty.call(settings, key) ? settings[key] : defaultSettings[key];
      seed[key] = String(value == null ? "" : value);
    });
    return seed;
  }

  function migrateLegacyModeLayouts(activeModeId) {
    if (String(storedSettings.modeLayoutSchemaVersion || "") === "2") {
      dashboardSettings.modeLayoutSchemaVersion = "2";
      return false;
    }

    var legacyLayout = modeLayoutSeed(dashboardSettings);
    var defaultLayout = modeLayoutSeed(defaultSettings);
    var modeLayouts = readModeLayouts();
    var modeIds = Object.keys(modeLayouts);
    var resolvedModeId = String(activeModeId || getActiveModeId() || "scene-work");
    var hasLegacyLayout = modeLayoutSettingKeys.some(function (key) {
      return legacyLayout[key] !== defaultLayout[key];
    });

    modeIds.forEach(function (modeId) {
      var modeLayout = modeLayouts[modeId];
      if (!modeLayout || typeof modeLayout !== "object" || Array.isArray(modeLayout)) {
        modeLayout = {};
      }
      modeLayouts[modeId] = Object.assign({}, legacyLayout, modeLayout);
    });

    if (!modeIds.length && hasLegacyLayout) {
      modeLayouts[resolvedModeId] = Object.assign({}, legacyLayout);
    }

    dashboardSettings.modeLayouts = JSON.stringify(modeLayouts);
    storedSettings.modeLayouts = dashboardSettings.modeLayouts;
    dashboardSettings.modeLayoutSchemaVersion = "2";
    storedSettings.modeLayoutSchemaVersion = "2";
    persistSettings();
    return true;
  }

  function getSetting(key) {
    if (modeLayoutSettingKeys.indexOf(key) !== -1) {
      var modeLayouts = readModeLayouts();
      var modeLayout = modeLayouts[getActiveModeId()];
      if (modeLayout && Object.prototype.hasOwnProperty.call(modeLayout, key)) {
        return modeLayout[key] == null ? "" : modeLayout[key];
      }
      if (String(storedSettings.modeLayoutSchemaVersion || "") === "2") {
        return defaultSettings[key] == null ? "" : defaultSettings[key];
      }
    }
    return dashboardSettings[key] == null ? "" : dashboardSettings[key];
  }

  function hasValue(key) {
    return String(getSetting(key) || "").trim() !== "";
  }

  function getUniFiNetworkEndpoint() {
    return hasValue("unifiNetworkEndpoint")
      ? getSetting("unifiNetworkEndpoint")
      : buildUrl(bridgeOrigin, "/api/unifi/network");
  }

  function isWidgetConfigured(widgetId) {
    if (widgetId === "weather" || widgetId === "hue" || widgetId === "calendar" || widgetId === "frigate") {
      return getWidgetState(widgetId) !== "Optional";
    }

    if (widgetId === "unifi-network") {
      return true;
    }

    return true;
  }

  function getWidgetState(widgetId) {
    if (surfaceStatuses[widgetId] && surfaceStatuses[widgetId].status) {
      return surfaceStatuses[widgetId].status;
    }

    if (widgetId === "setup") {
      if (!bridgeSetup.hydrated) {
        return "Checking";
      }
      return (!bridgeSetup.onboardingCompleted || bridgeSetup.needsAttention) ? "Needs Setup" : "Ready";
    }

    if (widgetId === "system" || widgetId === "network" || widgetId === "launchers" || widgetId === "quick-actions" || widgetId === "shortcuts" || widgetId === "audio" || widgetId === "media" || widgetId === "clipboard" || widgetId === "weather" || widgetId === "calendar" || widgetId === "hue") {
      return getSetupItem(widgetId).state;
    }

    if (widgetId === "unifi-network") {
      return getSetupItem("unifi").state || "Optional";
    }

    if (widgetId === "frigate") {
      var frigateState = getSetupItem("frigate").state || "Optional";
      return frigateState === "Optional" ? "Setup" : frigateState;
    }

    return surfaceContracts[widgetId]
      ? surfaceContracts[widgetId].defaultStatus
      : "Unavailable";
  }

  function updatePickerSurfaceStatus(widgetId) {
    if (!widgetId) { return; }
    [pickerNode, settingsCategoriesNode].forEach(function (node) {
      if (!node) { return; }
      Array.prototype.forEach.call(node.querySelectorAll("[data-widget-id]"), function (button) {
        if (button.getAttribute("data-widget-id") !== widgetId) { return; }
        var state = getWidgetState(widgetId);
        var surface = surfaceStatuses[widgetId];
        button.setAttribute("data-status", state);
        button.setAttribute("data-tone", surface ? surface.tone : getStateTone(state));
        button.setAttribute("aria-description", state + (surface && surface.detail ? ". " + surface.detail : ""));
      });
    });
  }

  function publishSurfaceStatus(widgetId, status, tone, detail) {
    var nextStatus = {
      status: status || "Unavailable",
      tone: tone || getStateTone(status),
      detail: detail || ""
    };
    var previousStatus = surfaceStatuses[widgetId];

    if (previousStatus
        && previousStatus.status === nextStatus.status
        && previousStatus.tone === nextStatus.tone
        && previousStatus.detail === nextStatus.detail) {
      return false;
    }

    surfaceStatuses[widgetId] = nextStatus;
    if (currentWidgetId === widgetId) {
      renderOriginStatus();
    }
    updatePickerSurfaceStatus(widgetId);
    return true;
  }

  function getStateTone(state) {
    if (state === "Ready" || state === "Available" || state === "Detected" || state === "Built in") {
      return "good";
    }
    if (state === "Unsupported" || state === "Checking" || state === "Not checked" || state === "Later" || state === "Locked") {
      return "muted";
    }
    if (state === "Setup" || state === "Needs Setup" || state === "Degraded") {
      return "warn";
    }
    if (state === "Unavailable") {
      return "danger";
    }
    return "muted";
  }

  function isWidgetSupported(widgetId) {
    if (widgetId === "system") {
      return bridgeCapabilities.system !== false;
    }

    if (widgetId === "network") {
      return bridgeCapabilities.network !== false;
    }

    if (widgetId === "audio") {
      return bridgeCapabilities.audio === true || bridgeCapabilities.media === true;
    }

    if (widgetId === "launchers") {
      return bridgeCapabilities.launchers === true;
    }

    if (widgetId === "quick-actions") {
      return bridgeCapabilities.quickActions === true;
    }

    if (widgetId === "shortcuts") {
      return bridgeCapabilities.shortcuts === true;
    }

    if (widgetId === "calendar") {
      return bridgeCapabilities.calendar === true;
    }

    if (widgetId === "media") {
      return bridgeCapabilities.media === true;
    }

    if (widgetId === "clipboard") {
      return bridgeCapabilities.clipboard === true;
    }

    if (widgetId === "weather") {
      return bridgeCapabilities.weather === true;
    }

    if (widgetId === "hue") {
      return bridgeCapabilities.hue === true;
    }

    if (widgetId === "frigate") {
      return bridgeCapabilities.frigate === true;
    }

    return true;
  }

  function isLocalProductWidget(widgetId) {
    return localProductWidgetIds.indexOf(widgetId) !== -1;
  }

  function parseLayoutOrder() {
    return String(getSetting("layoutOrder") || "")
      .split(",")
      .map(function (item) {
        return item.trim();
      })
      .filter(Boolean);
  }

  function getCardSize(widgetId) {
    try {
      var sizes = JSON.parse(String(getSetting("cardSizes") || "{}"));
      return ["compact", "standard", "wide"].indexOf(sizes[widgetId]) !== -1 ? sizes[widgetId] : "standard";
    } catch (error) {
      return "standard";
    }
  }

  function sortWidgetsByLayout(widgetList) {
    var order = parseLayoutOrder();
    if (!order.length) {
      return widgetList;
    }

    return widgetList.slice().sort(function (left, right) {
      var leftIndex = order.indexOf(left.id);
      var rightIndex = order.indexOf(right.id);

      leftIndex = leftIndex === -1 ? 10000 : leftIndex;
      rightIndex = rightIndex === -1 ? 10000 : rightIndex;

      if (leftIndex === rightIndex) {
        return 0;
      }

      return leftIndex - rightIndex;
    });
  }

  function shouldShowWidget(widget) {
    if (!widget) {
      return false;
    }
    if (String(getSetting("hiddenWidgets") || "").split(",").filter(Boolean).indexOf(widget.id) !== -1) {
      return false;
    }
    if (widget.id === "home" || widget.id === "scenes") {
      return true;
    }
    if (widget.id === "setup") {
      // Diagnostics is a permanent settings surface. Its status changes between
      // Ready and Needs Setup, but a healthy machine must not make the repair and
      // display-selection entry point disappear.
      return !perfMode;
    }

    if (widget.alwaysVisible || widget.tier === "product") {
      return true;
    }

    if (isLocalProductWidget(widget.id)) {
      return true;
    }

    if (widget.id === "system" || widget.id === "network") {
      return isWidgetSupported(widget.id);
    }

    if (widget.id === "audio") {
      return isWidgetSupported("audio");
    }

    if (widget.id === "quick-actions" || widget.id === "shortcuts") {
      return isWidgetSupported(widget.id);
    }

    if (widget.id === "clipboard") {
      // Clipboard contents are read only after the user opens this surface. The
      // lightweight health snapshot reports capability without enumerating data,
      // so keeping the entry discoverable does not weaken the private default.
      return isWidgetSupported(widget.id);
    }

    if (widget.id === "media") {
      return isWidgetSupported("media");
    }

    if (widget.id === "weather" || widget.id === "hue" || widget.id === "calendar" || widget.id === "frigate") {
      // Optional integrations remain visible as honest setup surfaces. Hiding
      // them until configured makes their renderers and deep links unreachable.
      return true;
    }

    if (widget.tier === "advanced") {
      return isWidgetConfigured(widget.id);
    }

    return true;
  }

  function getVisibleWidgets() {
    return sortWidgetsByLayout(widgets.filter(function (widget) {
      return shouldShowWidget(widget);
    }));
  }

  function getLayoutEditorWidgets() {
    return sortWidgetsByLayout(widgets.filter(function (widget) {
      return widget && widget.id !== "home" && navigation.sectionForWidget(widget.id) !== "settings";
    }));
  }

  function sceneWidgetIds() {
    var scenes = bridgeConfig && bridgeConfig.scenes ? bridgeConfig.scenes : {};
    var profiles = Array.isArray(scenes.profiles) ? scenes.profiles : [];
    var active = profiles.filter(function (scene) {
      return scene && scene.id === scenes.activeSceneId;
    })[0];
    var base = active && Array.isArray(active.widgets) ? active.widgets : ["home", "system", "network", "audio"];
    var pinned = String(getSetting("pinnedWidgets") || "").split(",").filter(Boolean);
    var hidden = String(getSetting("hiddenWidgets") || "").split(",").filter(Boolean);
    return base.concat(pinned).filter(function (id, index, list) {
      var optionalIntegration = id === "weather" || id === "calendar" || id === "hue";
      return hidden.indexOf(id) === -1
        && list.indexOf(id) === index
        && (!optionalIntegration || isWidgetConfigured(id));
    });
  }

  function getDestinationWidgets(destination) {
    var section = destination || primaryDestination;
    var entries = navigation.tabsForSection(section).map(function (tab) {
      return getWidgetById(tab.id);
    }).filter(Boolean);
    return section === "settings" ? entries : sortWidgetsByLayout(entries);
  }

  function getWidgetById(widgetId) {
    if (widgetId === "media") {
      widgetId = "audio";
    }

    return widgets.filter(function (entry) {
      return entry.id === widgetId;
    })[0] || null;
  }

  function hasWidgetId(widgetId) {
    if (widgetId === "media") {
      widgetId = "audio";
    }

    return widgets.some(function (entry) {
      return entry.id === widgetId;
    });
  }

  function getSchemaForWidget(widgetId) {
    return settingSchemas[widgetId] || null;
  }

  function getWidgetTitle(widget) {
    return typeof widget.getTitle === "function" ? widget.getTitle() : widget.title;
  }

  function getWidgetCopy(widget) {
    return typeof widget.getCopy === "function" ? widget.getCopy() : widget.copy;
  }

  function getWidgetKicker(widget) {
    return typeof widget.getKicker === "function" ? widget.getKicker() : (widget.kicker || "Active widget");
  }

  function getViewerLabel(widget) {
    return typeof widget.getViewerLabel === "function" ? widget.getViewerLabel() : (widget.viewerLabel || "Dashboard");
  }

  function createWidgets() {
    var registry = [
      {
        id: "home",
        title: "Home",
        requiresBridge: true,
        tier: "product",
        kicker: "Quick Look",
        copy: "Your most useful information and controls, all in one place.",
        viewerLabel: "Auxora"
      },
      {
        id: "scenes",
        title: "Profiles",
        requiresBridge: true,
        tier: "product",
        kicker: "Adaptive experience",
        copy: "Edit Profiles and automatic switching rules. Choose the active Profile from the header.",
        viewerLabel: "Manual + automatic"
      },
      {
        id: "setup",
        title: "Setup & status",
        kicker: "Setup & diagnostics",
        requiresBridge: true,
        getCopy: function () {
          return bridgeSetup.onboardingCompleted
            ? "Auto-detected services, optional permissions, and repair steps."
            : "Auxora scans this PC and prepares safe defaults automatically.";
        },
        getViewerLabel: function () {
          return (!bridgeSetup.onboardingCompleted || bridgeSetup.needsAttention) ? "Needs Setup" : "Ready";
        },
        buildSrc: function () {
          return buildUrl(widgetBase, "/widgets/setup-guide.html", {
            size: "full",
            rev: assetRevision,
            healthEndpoint: buildUrl(bridgeOrigin, "/api/health"),
            configEndpoint: buildUrl(bridgeOrigin, "/api/config"),
            dashboardConfigEndpoint: buildUrl(bridgeOrigin, "/api/config/dashboard"),
            weatherConfigEndpoint: buildUrl(bridgeOrigin, "/api/config/weather"),
            frigateConfigEndpoint: buildUrl(bridgeOrigin, "/api/config/frigate"),
            frigateTestEndpoint: buildUrl(bridgeOrigin, "/api/frigate/test"),
            hueEndpoint: buildUrl(bridgeOrigin, "/api/hue"),
            hueLinkEndpoint: buildUrl(bridgeOrigin, "/api/hue/link"),
            advanced: showAdvanced ? "1" : "",
            onboardingVersion: onboardingVersion
          });
        }
      },
      {
        id: "game-mode",
        title: "Game Mode",
        requiresBridge: true,
        tier: "product",
        kicker: "Launch mode",
        copy: "Launch games, then let the touch surface switch into a focused in-game HUD.",
        viewerLabel: "Game focus"
      },
      {
        id: "wow-forever",
        title: "WoW Forever",
        requiresBridge: false,
        tier: "product",
        kicker: "Adventure companion",
        copy: "Your character, quests, session goals, and travel notes for the journey through Azeroth.",
        viewerLabel: "Saved on this device"
      },
      {
        id: "theme-studio",
        title: "Theme Studio",
        requiresBridge: false,
        tier: "product",
        kicker: "Visual style",
        copy: "Theme, readability, performance, and Game Mode tuning for the touch surface.",
        viewerLabel: "Display tuning"
      },
      {
        id: "updates",
        title: "Updates",
        requiresBridge: true,
        tier: "product",
        kicker: "Release safety",
        copy: "Release checks and artifact trust from the local host, limited to channels supported by this build.",
        viewerLabel: "Release channel"
      },
      {
        id: "layout-editor",
        title: "Layout Editor",
        requiresBridge: false,
        tier: "product",
        kicker: "Customize",
        copy: "Choose where each panel appears, how wide it opens, and the order you see it. Every change saves automatically.",
        viewerLabel: "Profile layout"
      },
      {
        id: "privacy",
        title: "Privacy & Backup",
        requiresBridge: true,
        tier: "product",
        kicker: "Trust and portability",
        copy: "Local settings, sanitized diagnostics, backup, reset, and recovery.",
        viewerLabel: "Local-first"
      },
      {
        id: "installer",
        title: "Repair & recovery",
        requiresBridge: true,
        tier: "product",
        kicker: "Install health",
        copy: "Retry the dashboard, repair an installed copy, restart in Safe Mode, open logs, or quit.",
        viewerLabel: "Recovery tools"
      },
      {
        id: "system",
        title: "System Monitor",
        requiresBridge: true,
        copy: "CPU, GPU, and memory information from the local Auxora service.",
        getViewerLabel: function () {
          return "Local bridge";
        },
        buildSrc: function () {
          return buildUrl(widgetBase, "/widgets/system-monitor.html", {
            size: "full",
            rev: assetRevision,
            endpoint: buildUrl(bridgeOrigin, "/api/system"),
            gpuPowerEndpoint: buildUrl(bridgeOrigin, "/api/gpu-power")
          });
        }
      },
      {
        id: "tmog",
        title: "TMOG Companion",
        requiresBridge: true,
        tier: "product",
        kicker: "System performance",
        copy: "Live CPU, GPU, memory, disk, network, and thermal graphs, with quick access to your installed TMOG app.",
        viewerLabel: "Auxora telemetry"
      },
        {
          id: "network",
          title: "Network",
          requiresBridge: true,
          copy: "Gaming latency, throughput, local adapter state, and optional UniFi gateway detail.",
          getViewerLabel: function () {
            return getWidgetState("unifi-network") === "Ready" ? "UniFi linked" : "Network health";
          },
          buildSrc: function () {
            return buildUrl(widgetBase, "/widgets/network-widget.html", {
              size: "full",
              rev: assetRevision,
              endpoint: buildUrl(bridgeOrigin, "/api/network"),
              unifiEndpoint: getUniFiNetworkEndpoint(),
              unifiLinkEndpoint: buildUrl(bridgeOrigin, "/api/unifi/network/link"),
              unifiDisconnectEndpoint: buildUrl(bridgeOrigin, "/api/unifi/network/disconnect")
            });
          }
        },
      {
        id: "audio",
        title: "Audio & Media",
        requiresBridge: true,
        copy: "Control where sound plays, what is playing, app volumes, and tone.",
        getViewerLabel: function () {
          return "Sound and playback";
        },
        buildSrc: function () {
          return buildUrl(widgetBase, "/widgets/audio-output-panel.html", {
            size: "full",
            rev: assetRevision,
            endpoint: buildUrl(bridgeOrigin, "/api/audio"),
            actionBase: buildUrl(bridgeOrigin, "/api/audio")
          });
        }
      },
      {
        id: "quick-actions",
        title: "Windows tools",
        requiresBridge: true,
        copy: "Dark mode, Night Light, locking, Task Manager, Settings, and Recycle Bin actions.",
        getViewerLabel: function () {
          return "Windows shell";
        }
      },
      {
        id: "shortcuts",
        title: "Windows controls",
        requiresBridge: true,
        copy: "Power actions, notifications, and display controls Windows exposes on this PC.",
        getViewerLabel: function () {
          return "Windows shell";
        }
      },
      {
        id: "display-controls",
        title: "Display Controls",
        requiresBridge: true,
        copy: "Brightness, contrast, input, and power controls for monitors that expose DDC/CI.",
        getViewerLabel: function () {
          return "Windows DDC/CI";
        }
      },
      {
        id: "clipboard",
        title: "Clipboard History",
        requiresBridge: true,
        copy: "Recent clipboard history with one-tap restore.",
        getViewerLabel: function () {
          return "Windows clipboard";
        }
      },
      {
        id: "weather",
        title: "Weather",
        requiresBridge: true,
        copy: "Current, hourly, and five-day weather from Auxora.",
        getViewerLabel: function () {
          return getWidgetState("weather") === "Optional" ? "Optional" : (getSetting("city") + " / " + getSetting("units"));
        },
        buildSrc: function () {
          return buildUrl(widgetBase, "/widgets/weather-widget.html", {
            size: "full",
            rev: assetRevision,
            endpoint: buildUrl(bridgeOrigin, "/api/weather", {
              city: getSetting("city"),
              units: getSetting("units")
            })
          });
        }
      },
      {
        id: "calendar",
        title: "Calendar",
        requiresBridge: true,
        copy: "Upcoming events from the configured ICS feed.",
        getViewerLabel: function () {
          return getWidgetState("calendar") === "Optional" ? "Optional" : "ICS feed";
        },
        buildSrc: function () {
          return buildUrl(widgetBase, "/widgets/calendar-widget.html", {
            size: "full",
            rev: assetRevision,
            endpoint: buildUrl(bridgeOrigin, "/api/calendar")
          });
        }
      },
      {
        id: "hue",
        title: "Philips Hue",
        requiresBridge: true,
        copy: "Direct local light control with simple connection diagnostics.",
        getViewerLabel: function () {
          return bridgeConfig.hue.linked ? "Local bridge" : "Optional";
        },
        buildSrc: function () {
          return buildUrl(widgetBase, "/widgets/philips-hue-panel.html", {
            size: "full",
            rev: assetRevision,
            endpoint: buildUrl(bridgeOrigin, "/api/hue"),
            linkEndpoint: buildUrl(bridgeOrigin, "/api/hue/link"),
            actionBase: buildUrl(bridgeOrigin, "/api/hue")
          });
        }
      },
      {
        id: "frigate",
        title: "Camera Detection",
        requiresBridge: true,
        copy: "Recent local Frigate object detections and event snapshots, with setup in Settings > Setup & status.",
        getViewerLabel: function () {
          var frigate = bridgeConfig.frigate || {};
          return frigate.configured ? (frigate.camera || "All cameras") : "Setup";
        },
        buildSrc: function () {
          return buildUrl(widgetBase, "/widgets/frigate-detection-panel.html", {
            size: "full",
            rev: assetRevision,
            endpoint: buildUrl(bridgeOrigin, "/api/frigate"),
            refresh: "30000"
          });
        }
      }
    ];

    return registry.map(function (widget) {
      var contract = surfaceContracts[widget.id];
      if (!contract) {
        throw new Error("Surface registry contract missing for " + widget.id);
      }
      return Object.assign({}, contract, widget, { destination: navigation.sectionForWidget(widget.id) });
    });
  }

  function renderPicker() {
    var tabs = navigation.tabsForSection(primaryDestination);
    var html = getDestinationWidgets(primaryDestination).map(function (widget) {
      var tab = tabs.filter(function (entry) { return entry.id === widget.id; })[0];
      var selected = widget.id === currentWidgetId;
      return '<button type="button" id="dashboard-tab-' + widget.id + '" class="auxora-panel-link' + (selected ? ' is-active' : '') + '" data-ui-key="panel-' + widget.id + '" data-widget-id="' + widget.id + '" data-card-size="' + getCardSize(widget.id) + '" aria-pressed="' + selected + '" aria-controls="dashboard-inline-widget" title="' + escapeHtml(getWidgetCopy(widget)) + '">' + escapeHtml(tab.label) + '</button>';
    }).join("");
    var isSettings = primaryDestination === "settings";
    patchDashboardDom(pickerNode, isSettings ? "" : html);
    if (pickerNode) { pickerNode.hidden = isSettings; }
    if (settingsCategoriesNode) {
      settingsCategoriesNode.hidden = !isSettings;
      patchDashboardDom(settingsCategoriesNode, isSettings ? html : "");
    }
    getDestinationWidgets(primaryDestination).forEach(function (widget) { updatePickerSurfaceStatus(widget.id); });
    if (inlineViewerNode) { inlineViewerNode.setAttribute("aria-labelledby", "dashboard-tab-" + currentWidgetId); }
  }

  function isDrawerOpen(node) {
    return !!node && !node.classList.contains("is-hidden");
  }

  function drawerFocusableControls(node) {
    return Array.prototype.slice.call(node.querySelectorAll("button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])"))
      .filter(function (control) { return !control.closest("[hidden], [inert], .is-hidden") && control.getClientRects().length && window.getComputedStyle(control).visibility !== "hidden"; });
  }

  function renderPrimaryNavigation() {
    if (!primaryNavNode) { return; }
    var layout = navigation.normalizeSectionLayout(getSetting("sectionOrder"), getSetting("hiddenSections"));
    var ids = layout.order.filter(function (id) { return layout.hidden.indexOf(id) === -1; });
    patchDashboardDom(primaryNavNode, ids.map(function (id) {
      var section = navigation.sections.filter(function (item) { return item.id === id; })[0];
      return '<button type="button" class="auxora-section-link' + (id === primaryDestination ? ' is-active' : '') + '" data-ui-key="section-' + id + '" data-section-id="' + id + '" aria-pressed="' + (id === primaryDestination) + '">' + escapeHtml(section.label) + '</button>';
    }).join(""));
    if (settingsToggleNode) {
      settingsToggleNode.classList.toggle("is-active", primaryDestination === "settings");
      settingsToggleNode.setAttribute("aria-pressed", primaryDestination === "settings" ? "true" : "false");
    }
    var section = navigation.sections.filter(function (item) { return item.id === primaryDestination; })[0];
    setText("dashboard-section-title", section ? section.label : "Home");
    document.body.dataset.section = primaryDestination;
    renderHeaderModes();
  }

  function selectDestination(destination) {
    if (isTouchLockEnabled()) { return; }
    var selection = navigation.resolveNavigation({ storedDestination: destination, onboardingCompleted: true, sectionPanels: destinationPanels, lastWidget: currentWidgetId });
    selectWidget(selection.widgetId, true);
  }

  function applyScenePresentation(scene) {
    if (!scene) {
      return;
    }
    var presentation = {
      profileId: scene.id || "scene-work",
      themeId: normalizeThemeId(scene.themeId),
      accentColor: scene.accentColor || "",
      animationIntensity: String(scene.animationIntensity == null ? 25 : scene.animationIntensity),
      performanceBudget: scene.performanceBudget || "balanced"
    };
    if (!readModeLayouts()[scene.id || "scene-work"] && Array.isArray(scene.widgets)) {
      presentation.layoutOrder = scene.widgets.join(",");
    }
    saveDashboardSettings(presentation);
    document.body.dataset.scene = scene.id || "scene-work";
    document.body.dataset.density = scene.density || "comfortable";
  }

  function activeProfile() {
    var scenes = bridgeConfig && bridgeConfig.scenes ? bridgeConfig.scenes : {};
    return (Array.isArray(scenes.profiles) ? scenes.profiles : []).filter(function (profile) {
      return profile && profile.id === scenes.activeSceneId;
    })[0] || null;
  }

  // The theme belongs to the active Profile, so it comes back whenever that Profile does.
  function saveProfileTheme(themeId) {
    var profile = activeProfile();
    if (!profile || bridgeReachable !== true) {
      return Promise.resolve();
    }
    return postJson(buildUrl(bridgeOrigin, "/api/scenes/theme"), {
      sceneId: profile.id,
      themeId: normalizeThemeId(themeId)
    }, 5000).then(function (payload) {
      if (payload && Array.isArray(payload.profiles)) {
        bridgeConfig.scenes = payload;
      }
    }, function (error) {
      console.warn("Saving the Profile theme failed", error);
    });
  }

  // The running game, when no Profile names it yet, so one can be offered.
  function gameWithoutProfile() {
    var game = bridgeReachable === true ? gameForAutoOpen(gameActivity) : null;
    var gameKey = String(game && game.gameKey || "");
    if (!game || !gameKey || gameHasOwnProfile(game)) {
      return null;
    }
    return { gameKey: gameKey, name: String(game.name || "This game").trim().slice(0, 40) || "This game" };
  }

  // Gives the running game a Profile of its own, then lets the host switch to it.
  // Resolves to the Profile's name when it is now active, "" when it was created
  // but a manual choice is holding another Profile, and rejects on failure.
  function createGameProfile() {
    var game = gameWithoutProfile();
    if (!game) {
      return Promise.reject(new Error("No game is running without a Profile"));
    }
    return postJson(buildUrl(bridgeOrigin, "/api/scenes/game-profile"), { gameKey: game.gameKey, name: game.name }, 5000).then(function (payload) {
      if (!payload || !Array.isArray(payload.profiles)) {
        throw new Error("The Profile was not created");
      }
      bridgeConfig.scenes = payload;
      lastSceneEvaluationAt = 0;
      lastSceneEvaluationGame = "";
      return evaluateSceneContext(gameActivity);
    }).then(function () {
      var created = profileForGame(game);
      var active = activeProfile();
      if (created && active && created.id === active.id) {
        return String(active.name || "");
      }
      showTouchFeedback("Profile created. Pick it in the Profile selector to use it for this game.");
      return "";
    });
  }

  // Choosing a Profile by hand does not hold it on a timer. The host remembers the choice for what the
  // PC is doing right now: this game, or the music that is playing, or, with neither, as the everyday
  // Profile. Automatic switching stays on throughout.
  function activateScene(sceneId) {
    if (sceneId === "scene-night") {
      // Toggle the displayed variant, including a local Appearance override.
      // Night layers over the base Mode and leaves its native automation intact.
      var variant = resolveThemeVariant() === "night" ? "standard" : "night";
      saveDashboardSettings({ themeVariant: variant });
      renderQuickDrawer();
      showTouchFeedback("Night display " + (variant === "night" ? "on" : "off"));
      return Promise.resolve();
    }
    var game = gameForAutoOpen(gameActivity);
    var request = sceneContext(game);
    request.sceneId = sceneId;
    return postJson(buildUrl(bridgeOrigin, "/api/scenes/remember"), request, 7000).then(function (payload) {
      var name = payload.activeScene && payload.activeScene.name ? payload.activeScene.name : "Profile";
      var reason = String(payload.lastActivationReason || "");
      applySceneSnapshot(payload);
      renderQuickDrawer();
      showTouchFeedback(/this game/i.test(reason) ? name + " for " + (game && game.name ? game.name : "this game") + " from now on"
        : /media rule/i.test(reason) ? name + " while music plays from now on"
        : /everyday/i.test(reason) ? name + " is now your everyday Profile"
        : name + " active");
      return payload;
    });
  }

  function applySceneSnapshot(payload, preserveUnchanged) {
    if (!payload || !payload.activeScene) { return; }
    var previous = bridgeConfig.scenes && bridgeConfig.scenes.activeScene;
    var unchanged = previous && JSON.stringify(previous) === JSON.stringify(payload.activeScene);
    bridgeConfig.scenes = payload;
    if (!preserveUnchanged || !unchanged) { applyScenePresentation(payload.activeScene); }
    renderHeaderModes();
  }

  function resumeSceneAutomation() {
    return postJson(buildUrl(bridgeOrigin, "/api/scenes/resume"), {}, 7000).then(function (payload) {
      bridgeConfig.scenes = payload;
      applyScenePresentation(payload.activeScene);
      renderQuickDrawer();
      showTouchFeedback("Automatic switching resumed");
      return payload;
    });
  }

  function renderHeaderModes() {
    var node = document.getElementById("dashboard-mode-select");
    if (!node) { return; }
    var sceneConfig = bridgeConfig && bridgeConfig.scenes ? bridgeConfig.scenes : {};
    var profiles = (Array.isArray(sceneConfig.profiles) ? sceneConfig.profiles : []).filter(function (profile) {
      return profile && typeof profile.id === "string" && profile.id !== "scene-night" && profile.themeVariant !== "night";
    });
    var active = profiles.filter(function (scene) { return scene && scene.id === sceneConfig.activeSceneId; })[0];
    var available = bridgeReachable === true && profiles.length > 0;
    var selected = active ? active.id : "";
    if (modeActivationPending) { selected = node.getAttribute("data-pending-mode") || selected; }
    var html = !available || !selected ? '<option value="">' + (bridgeReachable === true ? 'Choose a Profile' : 'Profiles unavailable') + '</option>' : '';
    html += profiles.map(function (profile) {
      return '<option value="' + escapeHtml(profile.id) + '" data-ui-key="mode-' + escapeHtml(profile.id) + '">' + escapeHtml(profile.name || profile.id) + '</option>';
    }).join("");
    patchDashboardDom(node, html);
    node.value = selected;
    node.disabled = !available;
    node.setAttribute("aria-disabled", !available || modeActivationPending ? "true" : "false");
    node.setAttribute("aria-busy", modeActivationPending ? "true" : "false");
    // The line under "Profile" says what the current one is for, so it is clear what a new choice will change.
    var game = gameForAutoOpen(gameActivity);
    setText("dashboard-mode-state", modeActivationPending ? "Applying" : !available ? "Unavailable"
      : game ? "For " + (game.name || "this game")
      : /media rule/i.test(String(sceneConfig.lastActivationReason || "")) ? "While music plays"
      : active && active.id === sceneConfig.defaultSceneId ? "Everyday" : "Automatic");
  }

  function bindHeaderModeControl() {
    var node = document.getElementById("dashboard-mode-select");
    if (!node) { return; }
    node.addEventListener("change", function () {
      if (node.disabled || isTouchLockEnabled()) { return; }
      if (modeActivationPending) { renderHeaderModes(); return; }
      var id = node.value;
      var sceneConfig = bridgeConfig && bridgeConfig.scenes ? bridgeConfig.scenes : {};
      var valid = (sceneConfig.profiles || []).some(function (profile) {
        return profile && profile.id === id && profile.id !== "scene-night" && profile.themeVariant !== "night";
      });
      if (!valid) { renderHeaderModes(); return; }
      modeActivationPending = true;
      node.setAttribute("data-pending-mode", id);
      renderHeaderModes();
      activateScene(id).catch(function (error) {
        showTouchFeedback(error.message || "Profile change failed");
      }).finally(function () { modeActivationPending = false; node.removeAttribute("data-pending-mode"); renderHeaderModes(); markDashboardInteractionIdleSoon(); });
    });
  }

  function renderQuickDrawer() {
    renderHeaderModes();
    var displayNode = document.getElementById("dashboard-quick-display");
    if (!displayNode) { return; }
    patchDashboardDom(displayNode, '<div class="auxora-quick-night" role="group" aria-label="Night display">' +
      '<span>Night display</span>' + ["auto", "standard", "night"].map(function (variant) {
        var label = variant === "auto" ? "Automatic" : variant === "night" ? "On" : "Off";
        return '<button type="button" data-ui-key="night-' + variant + '" data-quick-night="' + variant + '" class="' + (normalizeThemeVariantPreference(getSetting("themeVariant")) === variant ? "is-active" : "") + '" aria-pressed="' + (normalizeThemeVariantPreference(getSetting("themeVariant")) === variant ? "true" : "false") + '">' + label + '</button>';
      }).join("") + '</div>');
  }

  // The quick drawer is modal: while it is open, keyboard focus belongs inside it.
  // Focus that lands elsewhere, or falls to the page, is put back on its first control.
  // A dialog opened on top of the drawer keeps its own focus.
  function keepFocusInQuickDrawer() {
    if (!quickDrawerNode || !isDrawerOpen(quickDrawerNode)) {
      return;
    }
    var active = document.activeElement;
    if (active && (quickDrawerNode.contains(active)
        || (active.closest && active.closest("dialog, [role='dialog'], [role='alertdialog']")))) {
      return;
    }
    (drawerFocusableControls(quickDrawerNode)[0] || quickDrawerNode).focus();
  }

  function setQuickDrawerOpen(open) {
    if (!quickDrawerNode || !quickToggleNode || (open && isTouchLockEnabled())) {
      return;
    }
    var scrim = document.getElementById("dashboard-quick-scrim");
    var wasOpen = isDrawerOpen(quickDrawerNode);
    if (open) {
      quickDrawerOpener = document.activeElement || quickToggleNode;
    }
    quickDrawerNode.classList.toggle("is-hidden", !open);
    quickToggleNode.classList.toggle("is-hidden", open);
    quickToggleNode.setAttribute("aria-expanded", open ? "true" : "false");
    quickDrawerNode.setAttribute("aria-hidden", open ? "false" : "true");
    document.body.classList.toggle("dashboard-native-page--quick-open", open);
    if (scrim) {
      scrim.classList.toggle("is-hidden", !open);
      scrim.setAttribute("aria-hidden", open ? "false" : "true");
    }
    renderDashboardChromeState();
    if (open) {
      renderQuickDrawer();
      if (quickControls) { quickControls.open(); }
      // Move focus in now. A timer alone can run late on a busy machine, which leaves focus on the page.
      keepFocusInQuickDrawer();
      window.setTimeout(keepFocusInQuickDrawer, 0);
      // Whatever is still starting up can take focus just after the drawer opens.
      window.setTimeout(keepFocusInQuickDrawer, 150);
    } else {
      if (quickControls) { quickControls.close(); }
      if (quickDrawerOpener && typeof quickDrawerOpener.focus === "function") {
        quickDrawerOpener.focus();
        quickDrawerOpener = null;
      }
    }
    if (!open && wasOpen) { markDashboardInteractionIdleSoon(); }
  }

  function widgetRequiresBridge(widget) {
    return Boolean(widget && widget.requiresBridge);
  }

  function clearInlineWidget() {
    widgetErrorGeneration += 1;
    clearWidgetError();
    if (inlineWidgetController && typeof inlineWidgetController.destroy === "function") {
      inlineWidgetController.destroy();
    }

    inlineWidgetController = null;
    activeInlineWidgetId = "";

    if (inlineViewerNode) {
      inlineViewerNode.classList.add("is-hidden");
      patchDashboardDom(inlineViewerNode, "");
    }
  }

  function persistNativeDashboardSettings(values) {
    var payload = {};
    var hasPayload = false;
    var channel;

    if (!bridgeReachable) {
      return;
    }

    if (Object.prototype.hasOwnProperty.call(values || {}, "performanceBudget")) {
      payload.performanceBudget = normalizeChoice(values.performanceBudget, "balanced", ["balanced", "battery", "game", "max"]);
      hasPayload = true;
    }

    if (Object.prototype.hasOwnProperty.call(values || {}, "themeReadability")) {
      payload.themeReadability = normalizeChoice(values.themeReadability, "normal", ["normal", "clean", "high-contrast", "visor"]);
      hasPayload = true;
    }

    if (Object.prototype.hasOwnProperty.call(values || {}, "releaseChannel") || Object.prototype.hasOwnProperty.call(values || {}, "updateChannel")) {
      channel = normalizeChoice(values.releaseChannel || values.updateChannel, "stable", ["stable", "beta", "nightly"]);
      payload.releaseChannel = channel;
      hasPayload = true;
    }

    if (Object.prototype.hasOwnProperty.call(values || {}, "gameModeAutoTune")) {
      payload.gameModeAutoTune = String(values.gameModeAutoTune || "0") !== "0";
      hasPayload = true;
    }

    if (Object.prototype.hasOwnProperty.call(values || {}, "animationIntensity")) {
      payload.animationIntensity = normalizeAnimationPercent(values.animationIntensity);
      hasPayload = true;
    }

    if (Object.prototype.hasOwnProperty.call(values || {}, "dashboardOpacity")) {
      payload.dashboardOpacity = normalizeOpacityPercent(values.dashboardOpacity);
      hasPayload = true;
    }

    if (Object.prototype.hasOwnProperty.call(values || {}, "themeId")
        || Object.prototype.hasOwnProperty.call(values || {}, "accentMode")
        || Object.prototype.hasOwnProperty.call(values || {}, "customAccentColor")
        || Object.prototype.hasOwnProperty.call(values || {}, "themeVariant")) {
      payload.themeId = normalizeThemeId(dashboardSettings.themeId);
      payload.accentMode = normalizeAccentMode(dashboardSettings.accentMode);
      payload.customAccentColor = payload.accentMode === "custom" ? (parseHexColor(dashboardSettings.customAccentColor) || "") : "";
      payload.themeVariant = normalizeThemeVariantPreference(dashboardSettings.themeVariant);
      hasPayload = true;
    }

    if (Object.prototype.hasOwnProperty.call(values || {}, "foregroundAppTrackingEnabled")) {
      payload.foregroundAppTrackingEnabled = String(values.foregroundAppTrackingEnabled || "0") !== "0";
      hasPayload = true;
    }

    if (!hasPayload) {
      return;
    }

    postJson(buildUrl(bridgeOrigin, "/api/config/dashboard"), payload, 6000).catch(function (error) {
      console.warn("Unable to persist native dashboard settings", error);
    });
  }

  function saveDashboardSettings(values) {
    var nextValues = values || {};
    var activeModeId = getActiveModeId();
    var layoutChanged = modeLayoutSettingKeys.some(function (key) {
      return Object.prototype.hasOwnProperty.call(nextValues, key);
    });
    var modeLayoutsChanged = Object.prototype.hasOwnProperty.call(nextValues, "modeLayouts");
    var importsLayoutSnapshot = modeLayoutsChanged
      || Object.prototype.hasOwnProperty.call(nextValues, "modeLayoutSchemaVersion");

    if (layoutChanged && !importsLayoutSnapshot && String(storedSettings.modeLayoutSchemaVersion || "") !== "2") {
      migrateLegacyModeLayouts(activeModeId);
    }

    Object.keys(nextValues).forEach(function (key) {
      dashboardSettings[key] = String(nextValues[key] == null ? "" : nextValues[key]);
      storedSettings[key] = dashboardSettings[key];
    });

    if (importsLayoutSnapshot && (layoutChanged || modeLayoutsChanged) && String(storedSettings.modeLayoutSchemaVersion || "") !== "2") {
      migrateLegacyModeLayouts(activeModeId);
    }

    var nextModeLayouts = readModeLayouts();
    var activeModeLayout = Object.assign({
      layoutOrder: defaultSettings.layoutOrder,
      pinnedWidgets: defaultSettings.pinnedWidgets,
      hiddenWidgets: defaultSettings.hiddenWidgets,
      cardSizes: defaultSettings.cardSizes
    }, nextModeLayouts[activeModeId] || {});

    if (layoutChanged && !modeLayoutsChanged) {
      modeLayoutSettingKeys.forEach(function (key) {
        if (Object.prototype.hasOwnProperty.call(nextValues, key)) {
          activeModeLayout[key] = dashboardSettings[key];
        }
      });

      nextModeLayouts[activeModeId] = activeModeLayout;
      dashboardSettings.modeLayouts = JSON.stringify(nextModeLayouts);
      storedSettings.modeLayouts = dashboardSettings.modeLayouts;
    }

    if (["themeId", "accentMode", "customAccentColor", "accentColor", "themeVariant"].some(function (key) {
      return Object.prototype.hasOwnProperty.call(nextValues, key);
    })) {
      var migratedTheme = migrateThemeSettings(dashboardSettings, Object.prototype.hasOwnProperty.call(nextValues, "accentColor"));
      ["themeSchemaVersion", "themeId", "accentMode", "customAccentColor", "accentColor", "themeVariant"].forEach(function (key) {
        dashboardSettings[key] = String(migratedTheme[key] || "");
        storedSettings[key] = dashboardSettings[key];
      });
    }

    if (Object.prototype.hasOwnProperty.call(nextValues, "releaseChannel")) {
      dashboardSettings.updateChannel = dashboardSettings.releaseChannel;
      storedSettings.updateChannel = dashboardSettings.releaseChannel;
    } else if (Object.prototype.hasOwnProperty.call(nextValues, "updateChannel")) {
      dashboardSettings.releaseChannel = dashboardSettings.updateChannel;
      storedSettings.releaseChannel = dashboardSettings.updateChannel;
    }

    persistNativeDashboardSettings(nextValues);
    persistSettings();
    applyDashboardPresentation();
    widgets = createWidgets();

    var currentWidget = getWidgetById(currentWidgetId || "system");
    updateWidgetMeta(currentWidget);
    renderPicker();
    renderDiagnostics();
    renderSettings(currentWidget);
  }

  function resetLocalDashboardSettings() {
    storedSettings = {};
    dashboardSettings = Object.assign({}, defaultSettings);
    persistSettings();
    applyDashboardPresentation();
    widgets = createWidgets();
    renderPrimaryNavigation();
    renderPicker();
    renderDiagnostics();
    renderSettings(getWidgetById(currentWidgetId || "system"));
  }

  function clearDashboardBrowserStorage() {
    try {
      window.localStorage.clear();
      window.sessionStorage.clear();
    } catch (error) {
      console.warn("Unable to clear dashboard browser storage", error);
    }

    storedSettings = {};
    dashboardSettings = Object.assign({}, defaultSettings);
    currentWidgetId = "setup";
    lastBridgeSnapshotKey = "";
    applyDashboardPresentation();
  }

  function resetAllLocalData() {
    return postJson(buildUrl(bridgeOrigin, "/api/config/reset"), {}, 15000).then(function (receipt) {
      if (!receipt || receipt.ok !== true) {
        throw new Error(receipt && receipt.message ? receipt.message : "Required app data could not be cleared.");
      }
      clearDashboardBrowserStorage();
      return refreshBridgeState({
        resolveInitialWidget: true,
        preferredWidgetId: "setup",
        explicitWidgetParam: true,
        reloadLocalSettings: true
      });
    });
  }

  function summarizeInlineWidget(widget) {
    return {
      id: widget.id,
      title: getWidgetTitle(widget),
      copy: getWidgetCopy(widget),
      state: getWidgetState(widget.id),
      configured: isWidgetConfigured(widget.id),
      tier: widget.tier || "core",
      requiresBridge: widgetRequiresBridge(widget)
    };
  }

  function handleInlineSetupUpdate(kind) {
    return refreshBridgeState({
      forceWeatherDefaults: kind === "weather",
      moveOffSetup: kind === "dashboard",
      reloadLocalSettings: kind === "local-settings",
      skipFrameReload: kind === "local-settings"
    });
  }

  function openSetupSection(sectionId) {
    if (isTouchLockEnabled()) { return; }
    requestedSetupSection = String(sectionId || "").trim();
    selectWidget("setup", true);
    requestedSetupSection = "";
  }

  function buildInlineWidgetEnv(widget, generation) {
    var widgetId = widget && widget.id ? widget.id : "";
    return {
      bridgeOrigin: bridgeOrigin,
      assetRevision: assetRevision,
      onboardingVersion: onboardingVersion,
      showAdvanced: showAdvanced,
      bridgeSetup: bridgeSetup,
      bridgeConfig: bridgeConfig,
      bridgeApp: bridgeApp,
      requestedSetupSection: requestedSetupSection,
      gameActivity: gameActivity,
      gameFaceHomeWidget: gameFacePreviousWidgetId || getFallbackPrimaryWidget(),
      getSetting: getSetting,
      getSettings: function () {
        return Object.assign({}, dashboardSettings);
      },
      getNowStripMode: function () { return nowStripMode; },
      setNowStripMode: setNowStripMode,
      getVisibleWidgets: function () {
        return getLayoutEditorWidgets().map(summarizeInlineWidget);
      },
      getSurfaceCatalog: function () {
        return widgets.map(function (widget) {
          return { id: widget.id, title: getWidgetTitle(widget), destination: widget.destination, category: widget.category };
        });
      },
      publishStatus: function (status, tone, detail) {
        if (!widgetId || widgetErrorGeneration !== generation || currentWidgetId !== widgetId) {
          return;
        }
        publishSurfaceStatus(widgetId, status, tone, detail);
      },
      reportWidgetError: function (error, phase) {
        if (!widgetId || widgetErrorGeneration !== generation || currentWidgetId !== widgetId) {
          return;
        }
        reportWidgetError(widget, error, phase || "updating", generation);
      },
      productThemes: window.AuxoraThemes.list.slice(),
      activeProfileName: function () {
        var profile = activeProfile();
        return profile && profile.name ? String(profile.name) : "";
      },
      saveProfileTheme: saveProfileTheme,
      gameWithoutProfile: gameWithoutProfile,
      createGameProfile: createGameProfile,
      saveSettings: saveDashboardSettings,
      normalizeReleaseChannel: function (value) { return normalizeReleaseChannelForVersion(value, bridgeApp.version); },
      resetSettings: resetLocalDashboardSettings,
      resetAllLocalData: resetAllLocalData,
      activateScene: activateScene,
      applySceneSnapshot: applySceneSnapshot,
      resumeSceneAutomation: resumeSceneAutomation,
      openSetupSection: openSetupSection,
      selectWidget: selectWidget,
      returnHomeFromGameFace: function () {
        var activeId = activeGameIdFromPayload(gameActivity);
        var targetWidget = gameFacePreviousWidgetId || getFallbackPrimaryWidget();
        if (targetWidget === "game-mode") {
          targetWidget = getFallbackPrimaryWidget();
        }
        if (activeId) {
          gameFaceSuppressedGameId = activeId;
        }
        selectWidget(targetWidget, true);
        showTouchFeedback("Home");
      },
      showTouchFeedback: showTouchFeedback,
      handleSetupUpdate: handleInlineSetupUpdate
    };
  }

  // A new screen lifts its cards in once (css/dashboard-shell.css, "Arrivals"). The class comes
  // off after the last card lands, so a later refresh of the same screen never replays it.
  var inlineArrivalTimer = 0;
  function playInlineArrival() {
    window.clearTimeout(inlineArrivalTimer);
    inlineViewerNode.classList.remove("is-arriving");
    inlineViewerNode.classList.add("is-arriving");
    inlineArrivalTimer = window.setTimeout(function () {
      inlineArrivalTimer = 0;
      if (inlineViewerNode) {
        inlineViewerNode.classList.remove("is-arriving");
      }
    }, 700);
  }

  function showInlineWidget(widget, reloadView) {
    if (!inlineViewerNode) {
      return;
    }

    var shouldRemount = reloadView !== false
      || activeInlineWidgetId !== widget.id
      || !inlineWidgetController;
    var generation;

    loadingNode.classList.add("is-hidden");
    emptyNode.classList.add("is-hidden");

    if (shouldRemount) {
      var arriving = activeInlineWidgetId !== widget.id;
      clearInlineWidget();
      generation = widgetErrorGeneration;
      inlineViewerNode.classList.remove("is-hidden");
      inlineViewerNode.scrollTop = 0;
      if (arriving) {
        playInlineArrival();
      }

      if (!window.InlineWidgets || typeof window.InlineWidgets.mountWidget !== "function") {
        showFrameEmpty(
          "Inline runtime unavailable",
          "The inline widget runtime could not be loaded. Reload the dashboard to restore native rendering."
        );
        return;
      }

      try {
        inlineWidgetController = window.InlineWidgets.mountWidget(widget, inlineViewerNode, buildInlineWidgetEnv(widget, generation));
        activeInlineWidgetId = widget.id;
      } catch (error) {
        activeInlineWidgetId = widget.id;
        reportWidgetError(widget, error, "starting", generation);
      }
      return;
    }

    inlineViewerNode.classList.remove("is-hidden");
    if (inlineWidgetController && typeof inlineWidgetController.refresh === "function") {
      generation = widgetErrorGeneration;
      Promise.resolve().then(function () {
        return inlineWidgetController.refresh();
      }).then(clearWidgetError).catch(function (error) {
        reportWidgetError(widget, error, "refreshing", generation);
      });
    }
  }

  function showFrameEmpty(title, copy) {
    clearInlineWidget();
    loadingNode.classList.add("is-hidden");
    setText("dashboard-widget-empty-title", title);
    setText("dashboard-widget-empty-copy", copy);
    emptyNode.classList.remove("is-hidden");
  }

  function updateWidgetMeta(widget) {
    if (!widget) { return; }
    document.body.dataset.activeWidgetId = widget.id;
    renderPrimaryNavigation();
    if (inlineViewerNode) {
      inlineViewerNode.dataset.cardSize = getCardSize(widget.id);
    }
  }

  function setRailCopy() {
    var copy = !bridgeSetup.hydrated
      ? "Auxora is checking the local service and companion display."
      : !bridgeSetup.onboardingCompleted
      ? "Finish the essentials once. Optional integrations remain available when you are ready."
      : bridgeSetup.needsAttention
        ? "System and Network stay available. Diagnostics is promoted only when something needs attention."
        : "System and Network stay front and center. Diagnostics remains available if anything changes.";

    if (showAdvanced) {
      copy = "Core widgets, optional setup panels, and advanced compatibility tools are available together.";
    }

    setText("dashboard-rail-copy", copy);
  }

  function renderDiagnostics() {
    renderOriginStatus();
  }

  function renderOriginStatus() {
    var node = diagnosticsInlineNode || document.getElementById("dashboard-status");
    if (!node) { return; }
    var surfaceState = currentWidgetId ? getWidgetState(currentWidgetId) : "Checking";
    var surface = surfaceStatuses[currentWidgetId];
    var tone = surface ? surface.tone : getStateTone(surfaceState);
    var globalState = bridgeReachable === false ? "Unavailable"
      : !bridgeSetup.hydrated ? "Checking"
      : !bridgeSetup.onboardingCompleted || bridgeSetup.needsAttention ? "Needs Setup" : "Ready";
    var globalTone = getStateTone(globalState);
    var severity = { good: 0, muted: 1, warn: 2, danger: 3 };
    var displayGlobal = severity[globalTone] > severity[tone];
    var status = displayGlobal ? globalState : surfaceState;
    node.textContent = status;
    node.setAttribute("data-status", status);
    node.setAttribute("data-surface-status", surfaceState);
    node.setAttribute("data-active-widget", currentWidgetId || "");
    node.setAttribute("data-tone", displayGlobal ? globalTone : tone);
    node.setAttribute("aria-label", status);
    node.setAttribute("title", surface && surface.detail ? surface.detail : status);
  }

  function renderNoSettingsCopy(widget) {
    if (widget.id === "setup") {
      return "Setup & status covers first-run setup, bridge health, and repairs.";
    }

    if (widget.id === "system" || widget.id === "network" || widget.id === "audio" || widget.id === "media") {
      return "This widget is ready without extra dashboard settings.";
    }

    if (widget.id === "quick-actions" || widget.id === "shortcuts" || widget.id === "clipboard") {
      return "This widget manages its own native settings and actions directly inside the panel.";
    }

    if (widget.id === "calendar") {
      return "Use Settings > Setup & status to set or repair the ICS calendar feed.";
    }

    if (widget.id === "hue") {
      return "Use Settings > Setup & status to link or repair the Hue bridge.";
    }

    if (widget.tier === "product" || isLocalProductWidget(widget.id)) {
      return "Game Mode keeps its recent Steam choice on this dashboard.";
    }

    return "This widget uses bridge defaults and does not need local dashboard settings.";
  }

  function renderGlobalSettings() {
    var opacity = getDashboardOpacityPercent();
    var readability = getThemeReadability();
    var budget = getPerformanceBudget();
    var autoTune = String(getSetting("gameModeAutoTune") || "1") !== "0";
    var autoFace = String(getSetting("gameModeAutoFace") || "1") !== "0";
    return '' +
      '<section class="router-settings__global">' +
        '<div class="router-settings__global-head">' +
          '<div>' +
            '<div class="router-settings__global-title">Display opacity</div>' +
            '<div class="router-settings__global-copy">Lower this to see through the dashboard while keeping controls usable.</div>' +
          '</div>' +
          '<div id="dashboard-opacity-value" class="router-settings__global-value">' + opacity + '%</div>' +
        '</div>' +
        '<input id="dashboard-opacity-slider" class="router-settings__slider" type="range" min="35" max="100" step="1" aria-label="Dashboard opacity" value="' + opacity + '">' +
        '<div class="router-settings__global-controls">' +
          '<label class="router-settings__field"><span>Readability</span><select id="dashboard-readability-select" class="router-settings__select">' +
            '<option value="normal"' + (readability === "normal" ? " selected" : "") + '>Normal</option>' +
            '<option value="clean"' + (readability === "clean" ? " selected" : "") + '>Clean</option>' +
            '<option value="high-contrast"' + (readability === "high-contrast" ? " selected" : "") + '>High contrast</option>' +
            '<option value="visor"' + (readability === "visor" ? " selected" : "") + '>Visor</option>' +
          '</select></label>' +
          '<label class="router-settings__field"><span>Performance</span><select id="dashboard-budget-select" class="router-settings__select">' +
            '<option value="balanced"' + (budget === "balanced" ? " selected" : "") + '>Balanced</option>' +
            '<option value="battery"' + (budget === "battery" ? " selected" : "") + '>Quiet</option>' +
            '<option value="game"' + (budget === "game" ? " selected" : "") + '>Game</option>' +
            '<option value="max"' + (budget === "max" ? " selected" : "") + '>Max</option>' +
          '</select></label>' +
        '</div>' +
        '<div class="router-settings__global-actions">' +
          '<label class="router-settings__checkbox"><input id="dashboard-autotune-toggle" type="checkbox"' + (autoTune ? " checked" : "") + '> Game Mode auto-tune</label>' +
          '<label class="router-settings__checkbox"><input id="dashboard-autoface-toggle" type="checkbox"' + (autoFace ? " checked" : "") + '> Game Mode auto-open</label>' +
          '<button id="dashboard-opacity-reset" class="router-settings__button" type="button">Reset opacity</button>' +
        '</div>' +
      '</section>';
  }

  function bindGlobalSettings() {
    var slider = document.getElementById("dashboard-opacity-slider");
    var valueNode = document.getElementById("dashboard-opacity-value");
    var resetButton = document.getElementById("dashboard-opacity-reset");
    var readabilitySelect = document.getElementById("dashboard-readability-select");
    var budgetSelect = document.getElementById("dashboard-budget-select");
    var autoTuneToggle = document.getElementById("dashboard-autotune-toggle");
    var autoFaceToggle = document.getElementById("dashboard-autoface-toggle");
    var initXnSlider = window.InlineWidgets && window.InlineWidgets.runtime && window.InlineWidgets.runtime.initXnSlider;

    function updateOpacity(nextValue, persistValue) {
      var normalized = normalizeOpacityPercent(nextValue);
      dashboardSettings.dashboardOpacity = String(normalized);
      slider.value = String(normalized);
      valueNode.textContent = normalized + "%";
      if (typeof initXnSlider === "function") {
        initXnSlider(slider);
      }
      applyDashboardOpacity();
      if (persistValue) {
        persistSettings();
      }
    }

    if (slider && valueNode) {
      if (typeof initXnSlider === "function") {
        initXnSlider(slider);
      }

      // Stable DOM updates retain these controls, so replace their owned handlers.
      slider.oninput = function () {
        updateOpacity(slider.value, false);
      };

      slider.onchange = function () {
        updateOpacity(slider.value, true);
      };
    }

    if (resetButton) {
      resetButton.onclick = function () {
        updateOpacity(defaultSettings.dashboardOpacity, true);
      };
    }

    if (readabilitySelect) {
      readabilitySelect.onchange = function () {
        saveDashboardSettings({
          themeReadability: normalizeChoice(readabilitySelect.value, "normal", ["normal", "clean", "high-contrast", "visor"])
        });
      };
    }

    if (budgetSelect) {
      budgetSelect.onchange = function () {
        saveDashboardSettings({
          performanceBudget: normalizeChoice(budgetSelect.value, "balanced", ["balanced", "battery", "game", "max"])
        });
      };
    }

    if (autoTuneToggle) {
      autoTuneToggle.onchange = function () {
        saveDashboardSettings({
          gameModeAutoTune: autoTuneToggle.checked ? "1" : "0"
        });
      };
    }

    if (autoFaceToggle) {
      autoFaceToggle.onchange = function () {
        saveDashboardSettings({
          gameModeAutoFace: autoFaceToggle.checked ? "1" : "0"
        });
      };
    }
  }

  function settingsContainsActiveControl() {
    return Boolean(settingsNode && document.activeElement && settingsNode.contains(document.activeElement));
  }

  function schedulePendingSettingsRender() {
    if (pendingSettingsRenderTimerId) {
      window.clearTimeout(pendingSettingsRenderTimerId);
    }
    pendingSettingsRenderTimerId = window.setTimeout(function () {
      var widget;
      pendingSettingsRenderTimerId = 0;
      if (!pendingSettingsWidgetId || settingsContainsActiveControl()) {
        return;
      }
      widget = getWidgetById(pendingSettingsWidgetId);
      pendingSettingsWidgetId = "";
      if (widget) {
        renderSettings(widget);
      }
    }, 0);
  }

  function replaceSettingsMarkup(html) {
    settingsRenderInProgress = true;
    try {
      patchDashboardDom(settingsNode, html);
    } finally {
      settingsRenderInProgress = false;
    }
  }

  function renderSettings(widget) {
    if (!widget || !settingsNode) {
      return;
    }
    if (settingsRenderInProgress) {
      pendingSettingsWidgetId = widget.id;
      schedulePendingSettingsRender();
      return;
    }
    if (settingsContainsActiveControl()) {
      pendingSettingsWidgetId = widget.id;
      return;
    }
    pendingSettingsWidgetId = "";
    settingsNode.hidden = widget.id !== "weather";
    if (settingsNode.hidden) { replaceSettingsMarkup(""); return; }
    if (perfMode) {
      replaceSettingsMarkup('<div class="router-settings__note">Display mode keeps the EDGE surface lean.</div>');
      renderDashboardChromeState();
      return;
    }

    var schema = getSchemaForWidget(widget.id);
    var widgetState = getWidgetState(widget.id);

    setText("dashboard-settings-title", schema ? schema.title : "Widget settings");
    setText("dashboard-settings-copy", schema ? schema.copy : renderNoSettingsCopy(widget));
    setStatus("dashboard-config-status", widgetState, getStateTone(widgetState));

    if (!schema) {
      replaceSettingsMarkup('' +
        '<div class="router-settings__empty">' +
          '<div class="router-settings__note">' + escapeHtml(renderNoSettingsCopy(widget)) + '</div>' +
        '</div>');
      renderDashboardChromeState();
      return;
    }

    if (!schema.fields.length) {
      replaceSettingsMarkup('' +
        '<div class="router-settings__empty">' +
          '<div class="router-settings__note">' + escapeHtml(schema.copy) + '</div>' +
        '</div>');
      renderDashboardChromeState();
      return;
    }

    replaceSettingsMarkup('' +
      '<form id="dashboard-settings-form" class="router-settings__form">' +
        '<div class="router-settings__grid">' +
          schema.fields.map(function (field) {
            var value = getSetting(field.key);
            var inputHtml = field.type === "select"
              ? '<select name="' + field.key + '">' +
                  field.options.map(function (option) {
                    var selected = option.value === value ? ' selected' : '';
                    return '<option value="' + escapeHtml(option.value) + '"' + selected + '>' + escapeHtml(option.label) + '</option>';
                  }).join("") +
                '</select>'
              : '<input type="' + (field.type || "text") + '" name="' + field.key + '" value="' + escapeHtml(value) + '" placeholder="' + escapeHtml(field.placeholder || "") + '">';

            return '' +
              '<label class="router-settings__field">' +
                '<span>' + escapeHtml(field.label) + '</span>' +
                inputHtml +
                (field.help ? '<small class="router-settings__field-help">' + escapeHtml(field.help) + '</small>' : "") +
              '</label>';
          }).join("") +
        '</div>' +
        '<div class="router-settings__actions">' +
          '<button class="router-settings__button is-primary" type="submit">Save settings</button>' +
          '<button id="dashboard-settings-reset" class="router-settings__button" type="button">Reset section</button>' +
        '</div>' +
        '<div class="router-settings__note">Saved locally in this browser for the real-time dashboard.</div>' +
      '</form>');
    bindSettingsForm(widget, schema);
    renderDashboardChromeState();
  }

  function renderForegroundTrackingControl(widget) {
    var dashboard = bridgeConfig && bridgeConfig.dashboard ? bridgeConfig.dashboard : {};
    var enabled = Boolean(dashboard.foregroundAppTrackingEnabled);
    if (!widget || (widget.id !== "setup" && widget.id !== "privacy")) {
      return "";
    }

    return '' +
      '<div class="router-settings__form" data-foreground-tracking-panel>' +
        '<label class="router-settings__field">' +
          '<span><input type="checkbox" data-foreground-tracking-setting' + (enabled ? " checked" : "") + '> Track the foreground app to build Recent Apps</span>' +
          '<small class="router-settings__field-help">Off by default. When on, Auxora observes the active executable and stores up to 24 names, paths, sources, and last-opened times locally. Turning it off clears that history.</small>' +
        '</label>' +
        '<div class="router-settings__note" role="status" data-foreground-tracking-status>' + (enabled ? "Foreground tracking is on." : "Foreground tracking is off.") + '</div>' +
      '</div>';
  }

  function bindForegroundTrackingControl() {
    var toggle = settingsNode.querySelector("[data-foreground-tracking-setting]");
    var status = settingsNode.querySelector("[data-foreground-tracking-status]");
    if (!toggle || !status) {
      return;
    }

    toggle.onchange = function () {
      var enabled = Boolean(toggle.checked);
      toggle.disabled = true;
      status.textContent = enabled ? "Enabling foreground tracking..." : "Disabling tracking and clearing recent history...";
      postJson(buildUrl(bridgeOrigin, "/api/config/dashboard"), {
        foregroundAppTrackingEnabled: enabled
      }, 8000).then(function (payload) {
        bridgeConfig = Object.assign({}, bridgeConfig, payload || {});
        status.textContent = enabled ? "Foreground tracking is on." : "Foreground tracking is off and recent history was cleared.";
      }).catch(function (error) {
        toggle.checked = !enabled;
        status.textContent = error.message || "Foreground tracking could not be changed.";
      }).finally(function () {
        toggle.disabled = false;
      });
    };
  }

  function bindSettingsForm(widget, schema) {
    var form = document.getElementById("dashboard-settings-form");
    var resetButton = document.getElementById("dashboard-settings-reset");

    if (!form || !resetButton) {
      return;
    }

    // Refresh the schema closure when the stable form is reused for another panel.
    form.onsubmit = function (event) {
      event.preventDefault();
      var formData = new FormData(form);

      schema.fields.forEach(function (field) {
        dashboardSettings[field.key] = String(formData.get(field.key) || "");
      });

      persistSettings();
      renderPicker();
      selectWidget(widget.id, false);
    };

    resetButton.onclick = function () {
      schema.fields.forEach(function (field) {
        dashboardSettings[field.key] = getDefaultSettingValue(field.key);
      });

      persistSettings();
      renderPicker();
      selectWidget(widget.id, false);
    };
  }

  function renderCurrentSelection(reloadFrame) {
    var widget = getWidgetById(currentWidgetId || "system");
    if (!widget || (perfMode && widget.id === "setup")) {
      widget = getWidgetById(getFallbackPrimaryWidget());
    }
    currentWidgetId = widget.id;
    primaryDestination = navigation.sectionForWidget(widget.id) || "home";

    updateWidgetMeta(widget);
    renderPicker();
    renderDiagnostics();
    renderSettings(widget);

    if (bridgeReachable === false && widgetRequiresBridge(widget) && widgetBase === bridgeOrigin) {
      hideLauncherDock();
      showFrameEmpty(
        "Local bridge unavailable",
        "The widget shell points at " + bridgeOrigin + ", but the localhost bridge is not responding. Start it, then retry."
      );
      renderOriginStatus();
      return;
    }

    renderOriginStatus();
    showInlineWidget(widget, reloadFrame);
    renderLauncherDock();
    updateNowPlayingStrip();
  }

  function persistWidgetChoice(widgetId) {
    try {
      window.localStorage.setItem(widgetStorageKey, widgetId);
      if (widgetId !== "setup") {
        window.localStorage.setItem(lastPrimaryWidgetStorageKey, widgetId);
      }
    } catch (error) {
      console.warn("Unable to persist dashboard selection", error);
    }
  }

  function getFallbackPrimaryWidget() {
    var storedLastPrimary = readStoredWidget(lastPrimaryWidgetStorageKey);
    var storedWidget = readStoredWidget(widgetStorageKey);
    var candidates = ["home", storedLastPrimary, storedWidget, "system"];
    for (var index = 0; index < candidates.length; index += 1) {
      var candidate = candidates[index];
      if (candidate && candidate !== "setup" && candidate !== "game-mode" && hasWidgetId(candidate)) {
        return candidate;
      }
    }

    return "home";
  }

  function resolveInitialWidget(preferredWidgetId, explicitWidgetParam, storedDestination) {
    var destination = storedDestination === undefined ? primaryDestination : storedDestination;
    var selection = navigation.resolveNavigation({
      requestedWidget: explicitWidgetParam ? preferredWidgetId : "",
      onboardingCompleted: perfMode || bridgeSetup.onboardingCompleted,
      storedDestination: destination,
      lastWidget: preferredWidgetId || (destination === "library" ? destinationPanels.library : "") || readStoredWidget(lastPrimaryWidgetStorageKey),
      sectionPanels: destinationPanels
    });
    primaryDestination = selection.sectionId;
    return selection.widgetId;
  }

  function selectWidget(widgetId, persistSelection) {
    var leavingSettings = primaryDestination === "settings";
    var widget = getWidgetById(widgetId);
    if (!widget) {
      showTouchFeedback("Panel unavailable");
      return;
    }
    primaryDestination = navigation.sectionForWidget(widget.id) || "home";
    try {
      window.localStorage.setItem(primaryDestinationStorageKey, primaryDestination);
    } catch (error) {
      console.warn("Unable to persist primary destination", error);
    }
    renderPrimaryNavigation();
    currentWidgetId = widget.id;
    persistDestinationPanel(primaryDestination, currentWidgetId);
    renderCurrentSelection(true);

    if (persistSelection) {
      persistWidgetChoice(currentWidgetId);
      setQueryParam("widget", currentWidgetId);
    }
    if (leavingSettings && primaryDestination !== "settings") { markDashboardInteractionIdleSoon(); }
  }

  function showLocalhostWarning(widgetId) {
    var widget = getWidgetById(widgetId);
    document.getElementById("dashboard-bridge-warning").classList.remove("is-hidden");
    currentWidgetId = widget.id;
    renderPicker();
    renderDiagnostics();
    renderSettings(widget);
    renderOriginStatus();
    showFrameEmpty(
      "Localhost required",
      "Live widgets are blocked from an HTTPS page when the bridge is HTTP on localhost. Open the localhost dashboard URL instead."
    );
  }

  function applyBridgeState(health, configSnapshot) {
    if (document.body) {
      document.body.dataset.bridgeHydrated = "true";
    }
    bridgeCapabilities = Object.assign({}, bridgeCapabilities, (health && health.capabilities) || {});
    var sceneIdBeforeRefresh = bridgeConfig.scenes && bridgeConfig.scenes.activeSceneId;
    var refreshedAfterFirstLoad = initialScenePresentationApplied;
    bridgeConfig = Object.assign({}, bridgeConfig, configSnapshot || {});

    if (!bridgeConfig.weather) {
      bridgeConfig.weather = {
        configured: false,
        city: defaultSettings.city,
        units: defaultSettings.units
      };
    }

    if (!bridgeConfig.calendar) {
      bridgeConfig.calendar = {
        configured: false,
        icsUrlConfigured: false,
        icsHost: ""
      };
    }

    if (!bridgeConfig.hue) {
      bridgeConfig.hue = {
        bridgeIp: "",
        configured: false,
        linked: false
      };
    }

    if (!bridgeConfig.unifi) {
      bridgeConfig.unifi = {
        configured: false,
        linked: false,
        host: "",
        site: "default"
      };
    }

    if (!bridgeConfig.frigate) {
      bridgeConfig.frigate = {
        configured: false,
        baseUrl: "",
        camera: "",
        endpoint: "/api/frigate",
        configEndpoint: "/api/config/frigate"
      };
    }

    if (!bridgeConfig.dashboard) {
      bridgeConfig.dashboard = {
        onboardingCompleted: false,
        onboardingCompletedAt: "",
        onboardingVersion: onboardingVersion
      };
    }

    bridgeConfig.dashboard = Object.assign({
      onboardingCompleted: false,
      onboardingCompletedAt: "",
      onboardingVersion: onboardingVersion,
      launcherReviewRequired: true,
      autoApplyLauncherSuggestions: false,
      foregroundAppTrackingEnabled: false,
      preferredDisplayId: "",
      preferredDisplayDeviceName: "",
      themeId: "focus",
      accentMode: "preset",
      customAccentColor: "",
      themeVariant: "auto",
      animationIntensity: 25,
      dashboardOpacity: 100,
      performanceBudget: "balanced",
      gameModeAutoTune: true,
      themeReadability: "normal",
      releaseChannel: "stable"
    }, bridgeConfig.dashboard);

    bridgeConfig.scenes = Object.assign({
      activeSceneId: "scene-work",
      defaultSceneId: "scene-work",
      automationEnabled: true,
      profiles: []
    }, bridgeConfig.scenes || {});
    var activeScene = (bridgeConfig.scenes.profiles || []).filter(function (scene) {
      return scene && scene.id === bridgeConfig.scenes.activeSceneId;
    })[0];
    bridgeConfig.scenes.activeScene = activeScene || bridgeConfig.scenes.activeScene || null;
    if (activeScene && document.body) {
      document.body.dataset.scene = activeScene.id;
      document.body.dataset.density = activeScene.density || "comfortable";
    }

    migrateLegacyModeLayouts(bridgeConfig.scenes.activeSceneId);

    bridgeApp = health && health.app ? Object.assign({ name: "Auxora", version: "" }, health.app) : { name: "Auxora", version: "" };
    bridgeSetup = health && health.setup ? Object.assign({ hydrated: true }, health.setup) : createBootSetupSummary();
    syncSettingsFromBridgeConfig();
    if (!initialScenePresentationApplied && activeScene && !hadExplicitStoredThemeSelection) {
      initialScenePresentationApplied = true;
      applyScenePresentation(activeScene);
    } else if (refreshedAfterFirstLoad && activeScene && sceneIdBeforeRefresh && activeScene.id !== sceneIdBeforeRefresh) {
      // The host changed Profile and this refresh saw it before the evaluation's own reply was handled.
      // That reply will find the Profile already current and apply nothing, so the theme is applied here.
      applyScenePresentation(activeScene);
    } else {
      initialScenePresentationApplied = true;
      applyDashboardPresentation();
    }
  }

  function handleBridgeOffline() {
    if (document.body) {
      document.body.dataset.bridgeHydrated = "true";
    }
    var widget = getWidgetById(currentWidgetId || "system");
    currentWidgetId = widget.id;
    bridgeReachable = false;
    bridgeSetup = createOfflineSetupSummary();
    hideLauncherDock();

    if (!widgetRequiresBridge(widget)) {
      renderCurrentSelection(true);
      return;
    }

    updateWidgetMeta(widget);
    renderPicker();
    renderDiagnostics();
    renderSettings(widget);
    renderOriginStatus();
    showFrameEmpty(
      "Local bridge unavailable",
      "Start the local bridge and retry. Then open Settings > Setup & status to review setup and diagnostics."
    );
  }

  function refreshBridgeState(options) {
    var settings = options || {};
    var wasReachable = bridgeReachable;
    var shouldReloadFrame = true;

    return Promise.all([
      fetchBridgeHealth(),
      fetchBridgeConfig()
    ]).then(function (results) {
      var nextBridgeSnapshotKey = JSON.stringify(results);
      var bridgeStateChanged = nextBridgeSnapshotKey !== lastBridgeSnapshotKey || wasReachable !== true;

      lastBridgeSnapshotKey = nextBridgeSnapshotKey;
      bridgeReachable = true;
      applyBridgeState(results[0], results[1]);

      if (settings.forceWeatherDefaults) {
        applyWeatherDefaultsFromBridgeConfig();
      }

      if (settings.reloadLocalSettings) {
        reloadDashboardSettings();
      }

      if (settings.resolveInitialWidget) {
        currentWidgetId = resolveInitialWidget(settings.preferredWidgetId, settings.explicitWidgetParam, settings.storedDestination);
        persistWidgetChoice(currentWidgetId);
        renderPrimaryNavigation();
      } else if (settings.moveOffSetup && currentWidgetId === "setup" && bridgeSetup.onboardingCompleted) {
        selectWidget(getFallbackPrimaryWidget(), true);
        refreshLauncherDock();
        return;
      }

      if (!bridgeStateChanged
        && settings.skipFrameReload
        && settings.resolveInitialWidget !== true
        && settings.moveOffSetup !== true
        && settings.forceWeatherDefaults !== true
        && settings.reloadLocalSettings !== true) {
        return;
      }

      shouldReloadFrame = !(settings.skipFrameReload && wasReachable === true);
      updateWidgetMeta(getWidgetById(currentWidgetId || "system"));
      renderCurrentSelection(shouldReloadFrame);
      refreshLauncherDock();
    }, function () {
      handleBridgeOffline();
    });
  }

  function checkBridgeAndRender(preferredWidgetId, explicitWidgetParam) {
    // Loading setup may temporarily select Settings. Hydration must resolve
    // against the saved startup destination, rather than that temporary screen.
    var startupDestination = primaryDestination;
    renderOriginStatus();
    currentWidgetId = resolveInitialWidget(preferredWidgetId, explicitWidgetParam);
    return refreshBridgeState({
      resolveInitialWidget: true,
      preferredWidgetId: preferredWidgetId,
      explicitWidgetParam: explicitWidgetParam,
      storedDestination: startupDestination
    });
  }

  window.addEventListener("error", function (event) {
    if (event && event.target && event.target !== window) {
      console.warn("Dashboard asset failed to load", event.target.src || event.target.href || event.target.tagName || "asset");
      return;
    }

    reportBackgroundDashboardError(
      "Dashboard runtime error",
      event && (event.error || event.message)
    );
  }, true);

  window.addEventListener("unhandledrejection", function (event) {
    reportBackgroundDashboardError(
      "Dashboard promise rejected",
      event ? event.reason : "Unknown promise rejection"
    );
  });

  function scheduleRenderedLayoutProbe() {
    if (getParam("renderedTest") !== "1") {
      return;
    }

    var attempts = 0;
    var runProbe = function () {
      attempts++;
      var viewport = { width: window.innerWidth, height: window.innerHeight };
      var visible = function (element) {
        var style = window.getComputedStyle(element);
        var rect = element.getBoundingClientRect();
        return style.display !== "none" && style.visibility !== "hidden" && rect.width > 0 && rect.height > 0;
      };
      var rectOf = function (selector) {
        var element = document.querySelector(selector);
        if (!element || !visible(element)) {
          return null;
        }
        var rect = element.getBoundingClientRect();
        return { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height };
      };
      var inBounds = function (rect) {
        return rect && rect.left >= -1 && rect.top >= -1 && rect.right <= viewport.width + 1 && rect.bottom <= viewport.height + 1;
      };
      var horizontallyInBounds = function (rect) {
        return rect && rect.left >= -1 && rect.right <= viewport.width + 1;
      };
      var overlaps = function (left, right) {
        return Boolean(left && right && left.left < right.right && left.right > right.left && left.top < right.bottom && left.bottom > right.top);
      };
      var shell = rectOf(".dashboard-stage-shell");
      var navigation = rectOf("#dashboard-section-nav");
      var viewer = rectOf(".router-viewer");
      var visibleControls = Array.prototype.slice.call(document.querySelectorAll("button, a[href], input, select, textarea"))
        .filter(visible);
      var requestedWidget = getParam("widget");
      var requestedPanelReady = requestedWidget !== "game-mode"
        || document.body.dataset.activeWidgetId === "game-mode";
      if ((!navigation || !viewer || visibleControls.length < 10 || !requestedPanelReady) && attempts < 20) {
        window.setTimeout(runProbe, 400);
        return;
      }
      var unnamed = visibleControls.filter(function (element) {
        return !(element.getAttribute("aria-label") || element.getAttribute("title") || element.textContent.trim() || element.labels && element.labels.length);
      });
      var undersized = visibleControls.filter(function (element) {
        var rect = element.getBoundingClientRect();
        var label = element.id ? document.querySelector('label[for="' + element.id + '"]') : element.closest("label");
        var labelRect = label ? label.getBoundingClientRect() : null;
        var effectiveWidth = Math.max(rect.width, labelRect ? labelRect.width : 0);
        var effectiveHeight = Math.max(rect.height, labelRect ? labelRect.height : 0);
        return effectiveWidth < 44 || effectiveHeight < 44;
      });
      var distanceViewport = viewport.width >= 1800 && viewport.height >= 600;
      var distanceUndersized = distanceViewport ? visibleControls.filter(function (element) {
        var rect = element.getBoundingClientRect();
        var label = element.id ? document.querySelector('label[for="' + element.id + '"]') : element.closest("label");
        var labelRect = label ? label.getBoundingClientRect() : null;
        var effectiveWidth = Math.max(rect.width, labelRect ? labelRect.width : 0);
        var effectiveHeight = Math.max(rect.height, labelRect ? labelRect.height : 0);
        return effectiveWidth < 54 || effectiveHeight < 54;
      }) : [];
      var distanceSmallControlText = distanceViewport ? visibleControls.filter(function (element) {
        var type = String(element.getAttribute("type") || "").toLowerCase();
        if (["range", "checkbox", "radio", "color"].indexOf(type) !== -1) return false;
        return parseFloat(window.getComputedStyle(element).fontSize) < 15;
      }) : [];
      renderQuickDrawer();
      var quickNavigationRemoved = !document.querySelector("[data-quick-widget], [data-quick-scene]");
      var undersizedText = Array.prototype.slice.call(document.querySelectorAll(".router-inline-widget *"))
        .filter(function (element) {
          return visible(element)
            && ["SCRIPT", "STYLE", "SVG", "PATH"].indexOf(element.tagName) === -1
            && element.children.length === 0
            && element.textContent.trim();
        })
        .filter(function (element) { return parseFloat(window.getComputedStyle(element).fontSize) < 12; })
        .map(function (element) {
          return element.className + ":" + element.textContent.trim().slice(0, 60) + "@" + window.getComputedStyle(element).fontSize;
        });
      var clippedPrimaryNavLabels = Array.prototype.slice.call(document.querySelectorAll("#dashboard-section-nav button"))
        .filter(visible)
        .filter(function (element) {
          return element.scrollWidth > element.clientWidth + 1 || element.scrollHeight > element.clientHeight + 1;
        })
        .map(function (element) { return element.textContent.trim(); });
      var settingsButton = document.querySelector('[data-section-id="settings"]');
      var keyboardFocus = false;
      var keyboardActivation = false;
      if (settingsButton && visible(settingsButton)) {
        settingsButton.focus();
        keyboardFocus = document.activeElement === settingsButton;
        settingsButton.click();
        keyboardActivation = settingsButton.classList.contains("is-active")
          || settingsButton.getAttribute("aria-current") === "page"
          || settingsButton.getAttribute("aria-pressed") === "true";
      }

      var result = {
        viewport: viewport,
        layoutClass: document.body.dataset.layoutClass || "",
        shell: shell,
        navigation: navigation,
        viewer: viewer,
        shellInBounds: inBounds(shell),
        shellHorizontallyInBounds: horizontallyInBounds(shell),
        navigationInBounds: inBounds(navigation),
        navigationHorizontallyInBounds: horizontallyInBounds(navigation),
        viewerInBounds: inBounds(viewer),
        viewerHorizontallyInBounds: horizontallyInBounds(viewer),
        horizontalOverflow: document.documentElement.scrollWidth > viewport.width + 1,
        navigationViewerOverlap: overlaps(navigation, viewer),
        keyboardFocus: keyboardFocus,
        keyboardActivation: keyboardActivation,
        visibleControlCount: visibleControls.length,
        quickNavigationRemoved: quickNavigationRemoved,
        undersizedText: undersizedText,
        clippedPrimaryNavLabels: clippedPrimaryNavLabels,
        undersizedControls: undersized.map(function (element) { return element.id || element.getAttribute("aria-label") || element.textContent.trim().slice(0, 60); }),
        distanceUndersizedControls: distanceUndersized.map(function (element) { return element.id || element.getAttribute("aria-label") || element.textContent.trim().slice(0, 60); }),
        distanceSmallControlText: distanceSmallControlText.map(function (element) {
          return (element.id || element.getAttribute("aria-label") || element.textContent.trim().slice(0, 60)) + "@" + window.getComputedStyle(element).fontSize;
        }),
        unnamedControls: unnamed.map(function (element) { return element.outerHTML.slice(0, 160); })
      };
      var output = document.createElement("script");
      output.id = "auxora-rendered-test-result";
      output.type = "application/json";
      output.textContent = JSON.stringify(result);
      document.body.appendChild(output);
    };
    window.setTimeout(runProbe, 600);
  }

  function bootDashboard() {
    try {
      document.body.dataset.bridgeHydrated = "false";
      var explicitWidgetParam = params.has("widget") && params.get("widget") !== "";
      var preferredWidgetId = getParam("widget") || readStoredWidget(widgetStorageKey) || "";

      pickerNode = document.getElementById("dashboard-section-tabs");
      settingsCategoriesNode = document.getElementById("dashboard-settings-categories");
      primaryNavNode = document.getElementById("dashboard-section-nav");
      inlineViewerNode = document.getElementById("dashboard-inline-widget");
      loadingNode = document.getElementById("dashboard-widget-loading");
      settingsNode = document.getElementById("dashboard-widget-settings");
      emptyNode = document.getElementById("dashboard-widget-empty");
      retryNode = document.getElementById("dashboard-widget-retry");
      diagnosticsInlineNode = document.getElementById("dashboard-status");
      settingsToggleNode = document.getElementById("dashboard-settings-toggle");
      touchLockToggleNode = document.getElementById("dashboard-touch-lock-toggle");
      touchUnlockNode = document.getElementById("dashboard-touch-unlock");
      touchLockScrimNode = document.getElementById("dashboard-touch-lock-scrim");
      launcherDockNode = document.getElementById("dashboard-launcher-dock");
      nowStripNode = document.getElementById("dashboard-now-strip");
      widgetErrorNode = document.getElementById("dashboard-widget-error");
      touchFeedbackNode = document.getElementById("dashboard-touch-feedback");
      quickDrawerNode = document.getElementById("dashboard-quick-drawer");
      quickToggleNode = document.getElementById("dashboard-quick-toggle");
      if (quickDrawerNode && window.AuxoraQuickControls) {
        quickControls = window.AuxoraQuickControls.create({
          root: quickDrawerNode,
          available: function (kind) {
            return bridgeReachable === true && !isLocalBridgeBlockedByPageOrigin()
              && !isTouchLockEnabled() && bridgeCapabilities[kind] === true;
          },
          get: function (path, signal) { return fetchJson(buildUrl(bridgeOrigin, path), 5000, { signal: signal }); },
          post: function (path, body) { return postJson(buildUrl(bridgeOrigin, path), body, 8000); }
        });
      }
      setText("dashboard-bridge-url", buildUrl(bridgeOrigin, "/dashboard.html").toString());
      if (settingsNode) {
        settingsNode.addEventListener("focusout", schedulePendingSettingsRender);
      }
      try {
        primaryDestination = window.localStorage.getItem(primaryDestinationStorageKey) || "home";
        destinationPanels = readDestinationPanels();
        nowStripMode = window.localStorage.getItem(nowStripModeStorageKey) || "auto";
        if (["auto", "pinned", "hidden"].indexOf(nowStripMode) === -1) {
          nowStripMode = "auto";
        }
      } catch (error) {
        primaryDestination = "home";
        destinationPanels = readDestinationPanels();
        nowStripMode = "auto";
      }
      document.body.classList.toggle("dashboard-native-page--perf", perfMode);
      dashboardSettings = buildInitialSettings();
      widgets = createWidgets();
      navigation.validateCatalog(widgets.map(function (widget) { return widget.id; }));
      applyDashboardPresentation();

      document.addEventListener("pointerdown", markDashboardInteractionActive, { passive: true });
      document.addEventListener("pointerup", markDashboardInteractionIdleSoon, { passive: true });
      document.addEventListener("pointercancel", markDashboardInteractionIdleSoon, { passive: true });
      document.addEventListener("input", function () {
        markDashboardInteractionActive();
        markDashboardInteractionIdleSoon();
      }, true);
      document.addEventListener("change", function () {
        markDashboardInteractionActive();
        markDashboardInteractionIdleSoon();
      }, true);

      setScale();
      initAmbientGraphics();
      renderPrimaryNavigation();

      retryNode.addEventListener("click", function () {
        refreshBridgeState({ moveOffSetup: false });
      });

      if (widgetErrorNode) {
        widgetErrorNode.addEventListener("click", function (event) {
          var actionNode = event.target && event.target.closest ? event.target.closest("[data-widget-error-action]") : null;
          var action = actionNode && actionNode.getAttribute("data-widget-error-action");
          if (action === "retry") {
            var failedWidget = getWidgetById(widgetErrorNode.dataset.widgetId || currentWidgetId);
            if (failedWidget) {
              showInlineWidget(failedWidget, true);
            }
          } else if (action === "home") {
            selectDestination("home");
          } else if (action === "copy") {
            var diagnostic = "Auxora panel diagnostic\n" + (widgetErrorNode.dataset.diagnostic || "No diagnostic available");
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(diagnostic).then(function () {
                showTouchFeedback("Diagnostic copied");
              }, function () {
                showTouchFeedback("Copy unavailable");
              });
            }
          }
        });
      }

      if (primaryNavNode) {
        primaryNavNode.addEventListener("click", function (event) {
          var target = event.target && event.target.closest ? event.target.closest("[data-section-id]") : null;
          if (target) {
            selectDestination(target.getAttribute("data-section-id"));
          }
        });
      }

      bindHeaderModeControl();

      if (quickToggleNode) {
        quickToggleNode.addEventListener("click", function () { setQuickDrawerOpen(true); });
        // Start reading sound and playback on the press, so the drawer opens with its controls ready.
        quickToggleNode.addEventListener("pointerdown", function () {
          if (quickControls && !isTouchLockEnabled()) { quickControls.prime(); }
        });
      }

      [pickerNode, settingsCategoriesNode].forEach(function (node) {
        if (!node) { return; }
        node.addEventListener("click", function (event) {
          var target = event.target && event.target.closest ? event.target.closest("[data-widget-id]") : null;
          if (target && !isTouchLockEnabled()) { selectWidget(target.getAttribute("data-widget-id"), true); }
        });
      });

      if (quickDrawerNode) {
        quickDrawerNode.addEventListener("click", function (event) {
          var close = event.target && event.target.closest ? event.target.closest("[data-quick-close]") : null;
          var night = event.target && event.target.closest ? event.target.closest("[data-quick-night]") : null;
          if (close) {
            setQuickDrawerOpen(false);
          } else if (night) {
            saveDashboardSettings({ themeVariant: night.getAttribute("data-quick-night") });
            renderQuickDrawer();
            showTouchFeedback("Night display " + night.textContent.trim());
          }
        });
      }

      if (quickDrawerNode) {
        document.addEventListener("focusin", keepFocusInQuickDrawer);
        quickDrawerNode.addEventListener("focusout", function (event) {
          if (!event.relatedTarget) {
            window.setTimeout(keepFocusInQuickDrawer, 0);
          }
        });
      }

      // A tap says "seen": a wait stops flashing, a finished or stopped session is put away.
      var claudeChipNode = document.getElementById("dashboard-claude-chip");
      if (claudeChipNode) {
        claudeChipNode.addEventListener("click", function () {
          claudeWatch.seenKey = claudeWatch.shownKey;
          renderClaudeChip();
        });
        pollClaudeWatch();
      }

      var playChipNode = document.getElementById("dashboard-play-chip");
      if (playChipNode) {
        playChipNode.addEventListener("click", function () {
          selectWidget(gameHomeWidgetId(gameActivity) || "game-mode", true);
        });
      }

      var quickScrimNode = document.getElementById("dashboard-quick-scrim");
      if (quickScrimNode) {
        quickScrimNode.addEventListener("click", function (event) {
          event.preventDefault();
          event.stopPropagation();
          setQuickDrawerOpen(false);
        });
      }

      document.addEventListener("keydown", function (event) {
        var drawer = isDrawerOpen(quickDrawerNode) ? quickDrawerNode : null;
        if (!drawer) {
          return;
        }
        if (event.key === "Escape") {
          event.preventDefault();
          setQuickDrawerOpen(false);
          return;
        }
        if (event.key !== "Tab") {
          return;
        }
        var focusable = drawerFocusableControls(drawer);
        if (!focusable.length) {
          event.preventDefault();
          drawer.focus();
          return;
        }
        var first = focusable[0];
        var last = focusable[focusable.length - 1];
        if (event.shiftKey && (document.activeElement === first || !drawer.contains(document.activeElement) || document.activeElement === drawer)) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && (document.activeElement === last || !drawer.contains(document.activeElement) || document.activeElement === drawer)) {
          event.preventDefault();
          first.focus();
        }
      });

      if (settingsToggleNode) {
        settingsToggleNode.addEventListener("click", function () { selectDestination("settings"); });
      }

      if (touchLockToggleNode) {
        touchLockToggleNode.addEventListener("click", function () {
          setTouchLockEnabled(!isTouchLockEnabled());
        });
      }

      if (touchUnlockNode) {
        touchUnlockNode.addEventListener("click", function () {
          setTouchLockEnabled(false);
        });
      }

      var dashboardStageNode = document.getElementById("dashboard-stage");
      if (dashboardStageNode) {
        ["click", "pointerdown", "touchstart", "wheel", "keydown"].forEach(function (eventName) {
          dashboardStageNode.addEventListener(eventName, blockLockedInteraction, { capture: true, passive: false });
        });
      }

      renderOriginStatus();
      setText("dashboard-selection-status", "Preparing dashboard");
      setRailCopy();
      renderPicker();
      renderDiagnostics();
      scheduleRenderedLayoutProbe();

      if (isLocalBridgeBlockedByPageOrigin()) {
        showLocalhostWarning(preferredWidgetId || "system");
        window.addEventListener("resize", setScale);
        return;
      }

      checkBridgeAndRender(preferredWidgetId, explicitWidgetParam).then(function () {
        maybeCheckForAvailableUpdate();
        maybeCheckRecoveryAvailability();
        return refreshGameActivity();
      }).catch(function (error) {
        reportFatalDashboardError(
          "Dashboard boot failed",
          error,
          "The dashboard could not finish starting."
        );
      });
      initLauncherDock();

      scheduleBridgeRefreshLoop();
      scheduleGameActivityLoop();

      window.addEventListener("resize", setScale);
    } catch (error) {
      reportFatalDashboardError(
        "Dashboard boot failed",
        error,
        "The dashboard could not finish starting."
      );
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    loadAssetRevision().then(bootDashboard, bootDashboard);
  });
}());
