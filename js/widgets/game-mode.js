(function () {
  var runtime = window.InlineWidgets && window.InlineWidgets.runtime;
  if (!runtime || typeof runtime.registerRenderer !== "function") {
    return;
  }

  var addListener = runtime.addListener;
  var buildBridgeUrl = runtime.buildBridgeUrl;
  var clamp = runtime.clamp;
  var createTimerLoop = runtime.createTimerLoop;
  var emptyState = runtime.emptyState;
  var emitTouchFeedback = runtime.emitTouchFeedback;
  var escapeHtml = runtime.escapeHtml;
  var findById = runtime.findById;
  var formatAge = runtime.formatAge;
  var formatDurationMs = runtime.formatDurationMs;
  var formatFps = runtime.formatFps;
  var formatMs = runtime.formatMs;
  var formatPercent = runtime.formatPercent;
  var formatTemp = runtime.formatTemp;
  var getAudioSessionLabel = runtime.getAudioSessionLabel;
  var isUsefulAudioSession = runtime.isUsefulAudioSession;
  var metricCard = runtime.metricCard;
  var networkLinkSpeed = runtime.networkLinkSpeed;
  var networkQualityLabel = runtime.networkQualityLabel;
  var networkQualityScore = runtime.networkQualityScore;
  var networkQualityTone = runtime.networkQualityTone;
  var networkTypeLabel = runtime.networkTypeLabel;
  var normalizeAudioPayload = runtime.normalizeAudioPayload;
  var normalizeNetworkSnapshot = runtime.normalizeNetworkSnapshot;
  var normalizeUnifiSnapshot = runtime.normalizeUnifiSnapshot;
  var nullableNumber = runtime.nullableNumber;
  var optionalNumber = runtime.optionalNumber;
  var patchStableDom = runtime.patchStableDom;
  var productThemes = runtime.productThemes;
  var requestJson = runtime.requestJson;
  var runCleanups = runtime.runCleanups;
  var saveSettings = runtime.saveSettings;
  var settingValue = runtime.settingValue;
  var statusPill = runtime.statusPill;
  var GAME_FOCUS_TOUCH_GRASS_MS = 3 * 60 * 60 * 1000;
  var statusTextFromPayload = runtime.statusTextFromPayload;
  var statusToneFromPayload = runtime.statusToneFromPayload;
  var text = runtime.text;

  var customGameModeProfile = {
    id: "custom",
    name: "Custom",
    themeId: "focus",
    accent: "#46bce8",
    secondary: "#7f9fb3",
    mood: "Dashboard theme"
  };
  var gameThemeKeywords = [
    { match: ["counter-strike", "cs2"], accent: "#f0b13e", secondary: "#4b7bff", mood: "Tactical amber" },
    { match: ["dota"], accent: "#c83c36", secondary: "#f0b13e", mood: "Ancient red" },
    { match: ["apex"], accent: "#ff5a36", secondary: "#23d0ff", mood: "Arena rush" },
    { match: ["elden", "dark souls", "sekiro"], accent: "#d6aa57", secondary: "#7c5cff", mood: "Boss fight" },
    { match: ["baldur"], accent: "#b455ff", secondary: "#ffcf5a", mood: "Arcane party" },
    { match: ["cyberpunk"], accent: "#f7ec39", secondary: "#00e0ff", mood: "Night city" },
    { match: ["helldivers"], accent: "#f5d742", secondary: "#2d7dff", mood: "Drop ready" },
    { match: ["rust"], accent: "#d36b3d", secondary: "#44f0c2", mood: "Survival" },
    { match: ["destiny"], accent: "#d7e6ff", secondary: "#7a5cff", mood: "Lightfall" },
    { match: ["warframe"], accent: "#20d6ff", secondary: "#f06cff", mood: "Void sprint" },
    { match: ["monster hunter"], accent: "#55d27a", secondary: "#ffb547", mood: "Hunt ready" },
    { match: ["stardew"], accent: "#7fd15f", secondary: "#f5c26b", mood: "Cozy farm" },
    { match: ["terraria"], accent: "#65d46e", secondary: "#4e9dff", mood: "Adventure" },
    { match: ["factorio"], accent: "#f28f38", secondary: "#8ed1ff", mood: "Factory flow" },
    { match: ["rimworld"], accent: "#d8c48f", secondary: "#ff6b86", mood: "Colony watch" },
    { match: ["palworld"], accent: "#39d8ff", secondary: "#8aff80", mood: "Open world" },
    { match: ["grand theft auto", "gta"], accent: "#44f0c2", secondary: "#ff4d8d", mood: "City neon" },
    { match: ["pubg"], accent: "#f6a33a", secondary: "#d8dbe2", mood: "Battle royale" },
    { match: ["rainbow six"], accent: "#42a5ff", secondary: "#ffb547", mood: "Breach ready" },
    { match: ["path of exile"], accent: "#b68050", secondary: "#ff4d6d", mood: "Dark loot" }
  ];

  function activeGameModeProfile(env) {
    return customGameModeProfile;
  }

  function gameModeProfileName(profile, game) {
    return text(game, "No game launched yet");
  }

  function gameModeProfileTheme(profile, env) {
    var theme = findById(productThemes(env), settingValue(env, "themeId", customGameModeProfile.themeId));
    var customAccent = settingValue(env, "accentMode", "preset") === "custom"
      ? settingValue(env, "customAccentColor", "")
      : "";
    return {
      id: theme.id,
      accent: customAccent || theme.accent || customGameModeProfile.accent,
      secondary: theme.secondary || customGameModeProfile.secondary,
      mood: text(theme.name, customGameModeProfile.mood)
    };
  }

  function themeForGame(game, env) {
    var theme = gameModeProfileTheme(customGameModeProfile, env);
    var gameName = text(game && game.name, "Game");
    var normalizedName = gameName.toLowerCase();
    var matchedTheme = gameThemeKeywords.filter(function (entry) {
      return entry.match.some(function (keyword) {
        return normalizedName.indexOf(keyword) !== -1;
      });
    })[0];

    if (matchedTheme) {
      return {
        profileId: customGameModeProfile.id,
        gameName: gameName,
        themeId: "game:" + gameName,
        accent: matchedTheme.accent,
        secondary: matchedTheme.secondary,
        mood: matchedTheme.mood
      };
    }

    return {
      profileId: customGameModeProfile.id,
      gameName: gameName,
      themeId: theme.id,
      accent: theme.accent,
      secondary: theme.secondary,
      mood: "Dashboard theme"
    };
  }

  function themeForSteamGame(game, env) {
    return themeForGame(game, env);
  }

  function normalizeGameActivityGame(game) {
    if (!game) {
      return null;
    }

    return {
      id: text(game.id || game.appId, ""),
      appId: text(game.appId, ""),
      name: text(game.name, "Game"),
      platform: text(game.platform, game.appId ? "Steam" : "Game"),
      source: text(game.source, ""),
      hasRuntimeIdentity: Boolean(game.hasRuntimeIdentity),
      canPin: Boolean(game.canPin),
      confidence: optionalNumber(game.confidence),
      reason: text(game.reason, ""),
      state: text(game.state, ""),
      focused: Boolean(game.focused),
      startedAt: text(game.startedAt, ""),
      sessionStartedAt: text(game.sessionStartedAt, ""),
      sessionDurationMs: optionalNumber(game.sessionDurationMs) || 0,
      artworkUrl: text(game.artworkUrl, ""),
      iconUrl: text(game.iconUrl, ""),
      tileLabel: text(game.tileLabel, "G")
    };
  }

  function normalizeGameActivityPayload(payload) {
    payload = payload || {};
    return {
      supported: payload.supported !== false,
      configured: Boolean(payload.configured),
      status: text(payload.status, payload.active ? "active" : "idle"),
      mode: text(payload.mode, payload.active ? "in-game" : "idle"),
      stateLabel: text(payload.stateLabel, payload.active ? "In game" : "Idle"),
      active: Boolean(payload.active && payload.activeGame),
      stale: Boolean(payload.stale),
      sampledAt: text(payload.sampledAt, ""),
      lastEndedAt: text(payload.lastEndedAt, ""),
      message: text(payload.message, payload.active ? "Game running." : "No active game detected."),
      source: text(payload.source, "running processes"),
      foregroundAppActive: Boolean(payload.foregroundAppActive),
      activeGame: normalizeGameActivityGame(payload.activeGame),
      lastGame: normalizeGameActivityGame(payload.lastGame),
      candidates: Array.isArray(payload.candidates) ? payload.candidates.map(normalizeGameActivityGame).filter(Boolean) : []
    };
  }

  function normalizeGamePerformancePayload(payload) {
    payload = payload || {};
    return {
      supported: payload.supported !== false,
      active: Boolean(payload.active),
      status: text(payload.status, "idle"),
      stale: Boolean(payload.stale),
      processId: nullableNumber(payload.processId),
      processName: text(payload.processName, ""),
      fps: nullableNumber(payload.fps),
      frameTimeMs: nullableNumber(payload.frameTimeMs),
      source: text(payload.source, "NVIDIA PresentMon"),
      fpsSource: text(payload.fpsSource, text(payload.source, "NVIDIA PresentMon")),
      readiness: text(payload.readiness, text(payload.status, "idle")),
      needsAdmin: Boolean(payload.needsAdmin),
      canRestartAsAdmin: Boolean(payload.canRestartAsAdmin),
      restartAsAdminEndpoint: text(payload.restartAsAdminEndpoint, "/api/system/restart-admin"),
      sampledAt: text(payload.sampledAt, ""),
      message: text(payload.message, "Shows once a game is running.")
    };
  }

  function normalizeSteamGamesPayload(payload) {
    payload = payload || {};
    return {
      supported: payload.supported !== false,
      configured: Boolean(payload.configured),
      status: text(payload.status, payload.configured ? "live" : "setup"),
      stale: Boolean(payload.stale),
      sampledAt: text(payload.sampledAt, ""),
      message: text(payload.message, payload.configured ? "Steam games are ready." : "Install games in Steam and Auxora will find them."),
      source: text(payload.source, "Steam library manifests"),
      libraryCount: optionalNumber(payload.libraryCount) || 0,
      activeGame: payload.activeGame ? {
        appId: text(payload.activeGame.appId, ""),
        name: text(payload.activeGame.name, "Steam Game"),
        installed: payload.activeGame.installed !== false,
        lastPlayed: text(payload.activeGame.lastPlayed, ""),
        sizeOnDisk: optionalNumber(payload.activeGame.sizeOnDisk),
        artworkUrl: text(payload.activeGame.artworkUrl, ""),
        tileLabel: text(payload.activeGame.tileLabel, "S")
      } : null,
      games: Array.isArray(payload.games) ? payload.games.map(function (game) {
        return {
          appId: text(game.appId, ""),
          name: text(game.name, "Steam Game"),
          installed: game.installed !== false,
          lastPlayed: text(game.lastPlayed, ""),
          sizeOnDisk: optionalNumber(game.sizeOnDisk),
          artworkUrl: text(game.artworkUrl, ""),
          tileLabel: text(game.tileLabel, "S")
        };
      }).filter(function (game) {
        return Boolean(game.appId);
      }) : []
    };
  }

  function normalizeGameModeSessionPayload(payload) {
    payload = payload || {};
    return {
      supported: payload.supported !== false,
      status: text(payload.status, "live"),
      message: text(payload.message, "Game Mode telemetry is live."),
      sampledAt: text(payload.sampledAt, ""),
      system: payload.system || {},
      audio: normalizeAudioPayload(payload.audio || {}),
      network: Object.assign({}, payload.network || {}, {
        unifi: normalizeUnifiSnapshot(payload.unifi || (payload.network && payload.network.unifi) || {})
      }),
      steam: normalizeSteamGamesPayload(payload.steam || {}),
      activity: normalizeGameActivityPayload(payload.activity || {}),
      performance: normalizeGamePerformancePayload(payload.performance || {}),
      collectorTimings: Array.isArray(payload.collectorTimings) ? payload.collectorTimings : []
    };
  }

  function gameModeThemeStyle(theme) {
    return "--game-accent:" + escapeHtml(theme.accent) + ";--game-secondary:" + escapeHtml(theme.secondary) + ";";
  }

  // The second line of a game on the shelf: how long it was played today when the play log has
  // that, else when it was last played (the later of the play log's and Steam's own record),
  // else the plain action. Calendar days, so a game played late last night reads "Yesterday".
  // `text` is short enough for the tile; `spoken` is the full sentence for a screen reader.
  function steamTileLine(game, stats, now, formatDuration) {
    var day = 24 * 60 * 60 * 1000;
    var midnight = function (ms) {
      var date = new Date(ms);
      return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
    };
    var steamPlayed = game && game.lastPlayed ? Date.parse(game.lastPlayed) : 0;
    var last = Math.max(stats && stats.lastPlayed > 0 ? stats.lastPlayed : 0, steamPlayed > 0 ? steamPlayed : 0);
    var daysAgo;
    var when;
    if (stats && stats.todayMs >= 60000 && typeof formatDuration === "function") {
      when = formatDuration(stats.todayMs) + " today";
      return { text: when, spoken: "Played " + when };
    }
    if (!(last > 0) || last > now + day) {
      return { text: "Launch", spoken: "" };
    }
    daysAgo = Math.max(0, Math.round((midnight(now) - midnight(last)) / day));
    when = daysAgo === 0 ? "Today"
      : daysAgo === 1 ? "Yesterday"
      : daysAgo < 14 ? daysAgo + " days ago"
      : daysAgo < 63 ? Math.round(daysAgo / 7) + " weeks ago"
      : daysAgo < 365 ? Math.round(daysAgo / 30) + " months ago"
      : "Over a year ago";
    return { text: when, spoken: "Last played " + when.charAt(0).toLowerCase() + when.slice(1) };
  }

  function renderGameModeSteamPad(steam, statusText, statusTone, launchingId, expandedAppId, env, played) {
    var games = Array.isArray(steam.games) ? steam.games : [];
    var total = Array.isArray(steam.games) ? steam.games.length : 0;
    var activeAppId = steam && steam.activeGame ? String(steam.activeGame.appId || "") : "";
    var savedGame = settingValue(env, "gameModeGame", "");
    return '' +
      '<article class="product-control-panel game-mode-steam-panel">' +
        '<div class="game-mode-steam-head">' +
          '<div>' +
            '<div class="metric-label">Steam games</div>' +
            '<strong>' + escapeHtml(total ? total + " installed" : "No games found") + '</strong>' +
            '<span>' + escapeHtml(total ? "Tap to launch. Hold a game to apply its look first." : text(steam.message, "Auxora scans your local Steam library.")) + '</span>' +
          '</div>' +
          '<div class="game-mode-steam-actions">' +
            '<button class="inline-button" type="button" data-action="steam-refresh"' + (launchingId ? " disabled" : "") + '>Rescan</button>' +
            (statusText && statusText !== "Ready" ? statusPill(statusText, statusTone) : '') +
          '</div>' +
        '</div>' +
        '<div class="game-mode-steam-dock" role="list" aria-label="Steam launch dock">' + (games.length ? games.map(function (game) {
          var theme = themeForSteamGame(game, env);
          var launching = launchingId === game.appId;
          var active = activeAppId === game.appId || savedGame === game.name;
          var expanded = expandedAppId === game.appId;
          var tileClass = "game-mode-steam-tile" + (active ? " is-active" : "") + (expanded ? " is-expanded" : "");
          var line = launching ? { text: "Launching", spoken: "" }
            : active ? { text: "Active look", spoken: "" }
            : expanded ? { text: "Look ready", spoken: "" }
            : typeof played === "function" ? played(game) : { text: "Launch", spoken: "" };
          return '' +
            '<div class="' + tileClass + '" style="' + gameModeThemeStyle(theme) + '" data-app-id="' + escapeHtml(game.appId) + '" role="listitem">' +
              '<button class="game-mode-steam-launch" type="button" data-action="steam-launch" data-app-id="' + escapeHtml(game.appId) + '" aria-label="' + escapeHtml("Launch " + game.name + (line.spoken ? ". " + line.spoken : "")) + '"' + (launchingId ? " disabled" : "") + '>' +
                '<span class="game-mode-steam-art">' + (game.artworkUrl
                  ? '<img src="' + escapeHtml(game.artworkUrl) + '" alt="' + escapeHtml(game.name) + '" loading="lazy">'
                  : '<span>' + escapeHtml(game.tileLabel) + '</span>') + '</span>' +
                '<span class="game-mode-steam-copy">' +
                  '<strong>' + escapeHtml(game.name) + '</strong>' +
                  '<small>' + escapeHtml(line.text) + '</small>' +
                '</span>' +
              '</button>' +
              (expanded ? '<div class="game-mode-steam-long-actions">' +
                '<button class="inline-button" type="button" data-action="steam-theme" data-app-id="' + escapeHtml(game.appId) + '"' + (launchingId ? " disabled" : "") + '>Theme</button>' +
                '<button class="inline-button is-primary" type="button" data-action="steam-launch" data-app-id="' + escapeHtml(game.appId) + '"' + (launchingId ? " disabled" : "") + '>Launch</button>' +
              '</div>' : '') +
            '</div>';
        }).join("") : emptyState("No Steam games", "Install games in Steam, then tap Rescan.")) + '</div>' +
      '</article>';
  }

  function gameActivityId(game) {
    return text(game && (game.id || game.appId || game.name), "");
  }

  function steamGameAsActivity(game) {
    if (!game) {
      return null;
    }

    return {
      id: "steam:" + text(game.appId, ""),
      appId: text(game.appId, ""),
      name: text(game.name, "Steam Game"),
      platform: "Steam",
      source: "Steam library",
      confidence: 96,
      reason: "Steam game is active.",
      startedAt: "",
      artworkUrl: text(game.artworkUrl, ""),
      iconUrl: "",
      tileLabel: text(game.tileLabel, "S")
    };
  }

  function renderGameFacePanel(savedGame, fallbackGameName, theme, activity, system, env) {
    var activeGame = activity && activity.activeGame ? activity.activeGame : null;
    var gameName = activeGame ? activeGame.name : "No game launched yet";
    var platform = activeGame ? text(activeGame.platform, "Game") : "Waiting";
    var detail = activeGame
      ? text(activeGame.reason, text(activeGame.source, "Running now"))
      : text(activity && activity.message, "No active game detected.");
    var session = activeGame && activeGame.startedAt ? formatAge(activeGame.startedAt) : "--";
    var artUrl = activeGame ? text(activeGame.artworkUrl || activeGame.iconUrl, "") : "";
    var tileLabel = activeGame ? text(activeGame.tileLabel, "G") : "GX";
    return '' +
      '<article class="product-control-panel game-face-panel" style="' + gameModeThemeStyle(theme) + '">' +
        '<div class="game-face-main">' +
          '<div class="game-face-art">' + (artUrl
            ? '<img src="' + escapeHtml(artUrl) + '" alt="' + escapeHtml(gameName) + '" loading="lazy">'
            : '<span>' + escapeHtml(tileLabel) + '</span>') + '</div>' +
          '<div class="game-face-copy">' +
            '<div class="metric-label">Game Mode status</div>' +
            '<strong>' + escapeHtml(gameName) + '</strong>' +
            '<span>' + escapeHtml(platform + (activeGame ? " - active now" : " - idle")) + '</span>' +
          '</div>' +
          '<button class="inline-button game-face-home-pill" type="button" data-action="game-face-home">Home</button>' +
        '</div>' +
        '<div class="game-face-detail">' + escapeHtml(detail) + '</div>' +
        '<div class="game-face-signals">' +
          '<div><span>GPU</span><strong>' + escapeHtml(formatPercent(system && system.gpu)) + '</strong></div>' +
          '<div><span>CPU</span><strong>' + escapeHtml(formatPercent(system && system.cpu)) + '</strong></div>' +
          '<div><span>RAM</span><strong>' + escapeHtml(formatPercent(system && system.ram)) + '</strong></div>' +
          '<div><span>Session</span><strong>' + escapeHtml(session) + '</strong></div>' +
        '</div>' +
      '</article>';
  }

  function gameFocusToneClass(tone) {
    var value = text(tone, "").toLowerCase();
    return value ? " is-" + value : "";
  }

  function gameFocusLoadTone(value, warnAt, dangerAt) {
    var parsed = nullableNumber(value);
    if (parsed == null) {
      return "muted";
    }
    if (parsed >= (dangerAt || 92)) {
      return "danger";
    }
    if (parsed >= (warnAt || 80)) {
      return "warn";
    }
    return "good";
  }

  function gameFocusLowTone(value, warnBelow, dangerBelow) {
    var parsed = nullableNumber(value);
    if (parsed == null) {
      return "muted";
    }
    if (parsed <= (dangerBelow || 30)) {
      return "danger";
    }
    if (parsed <= (warnBelow || 55)) {
      return "warn";
    }
    return "good";
  }

  // The FPS tile shows the number alone; its label already says FPS.
  function gameFocusFpsValue(fps) {
    var value = nullableNumber(fps);
    return value == null ? "--" : String(Math.round(value));
  }

  // Under the number: how long a frame takes, or why there is no number yet.
  function gameFocusFrameDetail(performance) {
    if (nullableNumber(performance && performance.fps) == null) {
      return text(performance && performance.message, "Waiting for the game's first frames");
    }
    return nullableNumber(performance.frameTimeMs) == null ? "" : formatMs(performance.frameTimeMs) + " per frame";
  }

  function renderGameFocusHudItem(label, value, detail, progress, tone, metricId) {
    var progressValue = optionalNumber(progress);
    var metricAttribute = metricId ? ' data-game-focus-metric="' + escapeHtml(metricId) + '"' : "";
    return '' +
      '<div class="game-focus-metric' + gameFocusToneClass(tone) + '"' + metricAttribute + '>' +
        '<span>' + escapeHtml(label) + '</span>' +
        '<strong data-game-focus-value>' + escapeHtml(value) + '</strong>' +
        '<small data-game-focus-detail>' + escapeHtml(detail || "") + '</small>' +
        '<i data-game-focus-progress' + (progressValue == null ? ' hidden' : ' style="--metric-fill:' + escapeHtml(String(clamp(progressValue, 0, 100))) + '%"') + '></i>' +
      '</div>';
  }

  function gameFocusProgress(value, ceiling) {
    var parsed = nullableNumber(value);
    return parsed == null ? null : clamp((parsed / (ceiling || 100)) * 100, 0, 100);
  }

  function formatGameFocusRate(value) {
    var parsed = optionalNumber(value);
    if (parsed == null) {
      return "--";
    }
    return (parsed >= 10 ? Math.round(parsed) : parsed.toFixed(1)) + " Mbps";
  }

  function gameFocusNetworkSummary(network) {
    var data = network || {};
    var unifi = data.unifi || normalizeUnifiSnapshot({});
    var ping = optionalNumber(data.ping != null ? data.ping : unifi.latencyMs);
    var normalizedNetwork = normalizeNetworkSnapshot(data);
    var score = networkQualityScore(normalizedNetwork, unifi);
    var tone = networkQualityTone(score);
    var provider = unifi.linked ? "UniFi" : unifi.detected ? "UniFi ready" : networkTypeLabel(data.type);
    return {
      ping: ping,
      pingLabel: ping == null ? "--" : Math.round(ping) + " ms",
      score: score,
      tone: tone,
      provider: provider,
      detail: networkQualityLabel(score, normalizedNetwork),
      download: formatGameFocusRate(data.download),
      upload: formatGameFocusRate(data.upload),
      clients: unifi.linked ? String(unifi.clients.total) : "--",
      aps: unifi.linked ? String(unifi.aps.length) : "--",
      linkSpeed: networkLinkSpeed(data.linkSpeedMbps)
    };
  }

  function gameFocusAudioOutput(audio) {
    var data = normalizeAudioPayload(audio || {});
    return data.devices.filter(function (device) {
      return device && device.isDefault;
    })[0] || data.devices[0] || null;
  }

  function gameFocusMicInput(audio) {
    var data = normalizeAudioPayload(audio || {});
    return data.inputDevices.filter(function (device) {
      return device && device.isDefault;
    })[0] || data.inputDevices[0] || null;
  }

  function gameFocusMicState(audio) {
    var data = normalizeAudioPayload(audio || {});
    var input = gameFocusMicInput(data);
    var volume = optionalNumber(data.inputVolume);
    var muted = data.inputMuted === true;

    if (!input) {
      return {
        available: false,
        label: "No mic",
        detail: "No input device",
        button: "No mic",
        signal: "No mic",
        mode: "none",
        progress: null,
        tone: "muted"
      };
    }

    return {
      available: true,
      label: muted ? "Muted" : volume == null ? "Live" : Math.round(volume) + "%",
      detail: compactAudioName(input.name),
      button: muted ? "Unmute mic" : "Mute mic",
      // What the button shows: the microphone's state, not the action. The action is its label for screen readers.
      signal: muted ? "Mic muted" : "Mic live",
      mode: muted ? "muted" : "live",
      progress: volume,
      tone: muted ? "warn" : "good"
    };
  }

  function compactAudioName(name) {
    var value = text(name, "No output");
    value = value.replace(/\s*\([^)]*\)/g, "").trim();
    return value || text(name, "No output");
  }

  function gameFocusTileLabel(game) {
    var name = text(game && game.name, "");
    var fallback = text(game && game.tileLabel, "GX");
    var tokens = name.toUpperCase().match(/[A-Z0-9]+/g) || [];
    var last = tokens.length ? tokens[tokens.length - 1] : "";
    var romanMap = {
      I: "1",
      II: "2",
      III: "3",
      IV: "4",
      V: "5",
      VI: "6",
      VII: "7",
      VIII: "8",
      IX: "9",
      X: "10"
    };

    if (tokens.length > 1 && (romanMap[last] || /^\d{1,2}$/.test(last))) {
      return tokens[0].charAt(0) + (romanMap[last] || last);
    }

    if (tokens.length > 1) {
      return tokens.slice(0, 2).map(function (part) {
        return part.charAt(0);
      }).join("");
    }

    return fallback;
  }

  function gameFocusSessionDurationMs(game) {
    var duration = optionalNumber(game && game.sessionDurationMs);
    if (duration != null && duration > 0) {
      return duration;
    }

    var startedAt = text(game && (game.sessionStartedAt || game.startedAt), "");
    var startedTime = startedAt ? new Date(startedAt).getTime() : NaN;
    return Number.isFinite(startedTime) && startedTime > 0 ? Math.max(0, Date.now() - startedTime) : 0;
  }

  function gameFocusSessionDisplay(durationMs) {
    var duration = optionalNumber(durationMs) || 0;
    return duration >= GAME_FOCUS_TOUCH_GRASS_MS ? "Go touch grass" : formatDurationMs(duration);
  }

  function gameFocusSessionText(game) {
    var duration = gameFocusSessionDurationMs(game);
    return duration > 0 ? gameFocusSessionDisplay(duration) : "Just now";
  }

  function gameFocusAudioSessions(audio, game) {
    var data = normalizeAudioPayload(audio || {});
    var gameName = text(game && game.name, "").toLowerCase();
    return data.sessions.filter(isUsefulAudioSession).sort(function (left, right) {
      var leftName = text(left && left.name, "").toLowerCase();
      var rightName = text(right && right.name, "").toLowerCase();
      var leftGame = gameName && leftName.indexOf(gameName) !== -1;
      var rightGame = gameName && rightName.indexOf(gameName) !== -1;
      if (leftGame !== rightGame) {
        return leftGame ? -1 : 1;
      }
      return (optionalNumber(right.volume) || 0) - (optionalNumber(left.volume) || 0);
    });
  }

  function renderGameFocusAudioRows(sessions, game) {
    var visible = sessions.slice(0, 6);
    var gameName = text(game && game.name, "").toLowerCase();
    if (!visible.length) {
      return '<div class="game-focus-empty">No active app audio</div>';
    }

    return visible.map(function (session) {
      var isGame = gameName && text(session && session.name, "").toLowerCase().indexOf(gameName) !== -1;
      var sessionTargetLabel = isGame ? text(game && game.name, "Game") + " audio" : getAudioSessionLabel(session);
      return '' +
        '<div class="game-focus-audio-row' + (isGame ? " is-game" : "") + (session.muted ? " is-muted" : "") + '">' +
          '<div>' +
            '<strong>' + escapeHtml(isGame ? "Game audio" : getAudioSessionLabel(session)) + '</strong>' +
            '<span>' + escapeHtml(session.muted ? "Muted" : "Live") + '</span>' +
          '</div>' +
          '<b>' + escapeHtml(formatPercent(session.volume)) + '</b>' +
          '<button class="inline-button" type="button" data-action="game-session-mute" data-session-id="' + escapeHtml(text(session.id, "")) + '" aria-label="' + escapeHtml((session.muted ? "Unmute " : "Mute ") + sessionTargetLabel) + '">' + (session.muted ? "Unmute" : "Mute") + '</button>' +
        '</div>';
    }).join("");
  }

  function gameFocusFpsAdminLabel(restarting) {
    return restarting ? "Restarting" : "Fix FPS (admin)";
  }

  function gameFocusCanFixFps(performance) {
    var message = text(performance && performance.message, "").toLowerCase();
    var readiness = text(performance && performance.readiness, "").toLowerCase();
    return Boolean(performance && (performance.canRestartAsAdmin || performance.needsAdmin))
      || readiness === "needs-admin"
      || message.indexOf("admin") !== -1
      || message.indexOf("elevated") !== -1
      || message.indexOf("approve") !== -1;
  }

  // The frame rate counter's own card. With no game running it has nothing to say that
  // the FPS card above it does not already say, so it is left out.
  // What the host says about Discord beside the running game: a balance to show, or whether
  // Discord is open at all. The sums match AudioBlend.VolumesAt in the host.
  function discordChatState(payload) {
    if (!payload || typeof payload !== "object" || payload.other !== "chat") {
      return null;
    }
    if (payload.available === true) {
      var position = Number(payload.position);
      position = isFinite(position) ? Math.min(100, Math.max(0, Math.round(position))) : 50;
      return { kind: "blend", position: position, game: position <= 50 ? 100 : Math.round((100 - position) * 2), chat: position >= 50 ? 100 : Math.round(position * 2) };
    }
    return { kind: payload.otherRunning === true ? "quiet" : "closed" };
  }

  // The Discord row of the in-game screen. Both making sound: one slider, the game at one end
  // and Discord at the other, both full in the middle. Otherwise: what Discord is doing, and a
  // button that brings it up.
  function renderDiscordRow(chat) {
    if (!chat) {
      return "";
    }
    if (chat.kind === "blend") {
      return '' +
        '<span class="game-focus-discord-side">Game <b data-game-chat-game>' + chat.game + '</b></span>' +
        '<input class="inline-range" type="range" min="0" max="100" step="5" value="' + chat.position + '" data-game-chat-blend' +
          ' aria-label="Balance between game volume and Discord volume" aria-valuetext="Game ' + chat.game + ' percent, Discord ' + chat.chat + ' percent">' +
        '<span class="game-focus-discord-side">Discord <b data-game-chat-chat>' + chat.chat + '</b></span>';
    }
    return '' +
      '<div class="game-focus-discord-copy"><strong>Discord</strong><small>' + (chat.kind === "quiet" ? "Open, not making sound" : "Not open") + '</small></div>' +
      '<button class="inline-button" type="button" data-action="discord-open">' + (chat.kind === "quiet" ? "Show Discord" : "Open Discord") + '</button>';
  }

  // "This week": time played over the last seven days as seven bars, one line on the week,
  // and the games it went on. Nothing at all until a game has been played with Auxora open.
  function renderPlayWeekCard(week, formatDuration) {
    if (!week || !week.everPlayed || typeof formatDuration !== "function") {
      return "";
    }
    var peak = week.days.reduce(function (most, day) { return Math.max(most, day.ms); }, 0);
    var played = week.totalMs >= 60000;
    var line = !played ? "Nothing played in the last seven days."
      : week.bestDay && week.bestDay.ms < week.totalMs ? "Most " + (week.bestDay.name === "today" ? "today" : "on " + week.bestDay.name) + ": " + formatDuration(week.bestDay.ms) + "."
      : week.bestDay ? "All of it " + (week.bestDay.name === "today" ? "today" : "on " + week.bestDay.name) + "."
      : "";
    var topGame = week.games.length ? week.games[0].ms : 0;
    return '' +
      '<article class="product-control-panel game-week-card" data-ui-key="game-week">' +
        '<div class="game-week-head"><span class="game-week-label">This week</span><strong class="game-week-total">' + escapeHtml(played ? formatDuration(week.totalMs) : "0 min") + '</strong></div>' +
        (line ? '<p class="game-week-line">' + escapeHtml(line) + '</p>' : '') +
        '<div class="game-week-bars" role="img" aria-label="Time played on each of the last seven days">' + week.days.map(function (day) {
          return '<div class="game-week-day' + (day.today ? ' is-today' : '') + '"><i style="height:' + (peak > 0 && day.ms > 0 ? Math.max(4, Math.round(day.ms / peak * 100)) : 0) + '%"></i><span>' + escapeHtml(day.label) + '</span></div>';
        }).join("") + '</div>' +
        (week.games.length ? '<ol class="game-week-games">' + week.games.map(function (game) {
          return '<li><span>' + escapeHtml(game.name) + '</span><b>' + escapeHtml(formatDuration(game.ms)) + '</b><i style="width:' + Math.max(4, Math.round(game.ms / topGame * 100)) + '%"></i></li>';
        }).join("") + '</ol>' : '') +
      '</article>';
  }

  function renderFrameRateCard(performance, restarting) {
    var readiness = text(text(performance && performance.readiness, performance && performance.status), "").toLowerCase();
    var needsAdmin = Boolean(performance && performance.needsAdmin);
    var tone = needsAdmin ? "warn" : readiness === "live" ? "good" : readiness === "starting" ? "warn" : "muted";
    var label = needsAdmin ? "Needs admin" : readiness === "live" ? "Live" : readiness === "starting" ? "Starting" : "Not measuring";
    var action = gameFocusCanFixFps(performance)
      ? '<button class="inline-button is-primary" type="button" data-action="restart-game-admin">' + gameFocusFpsAdminLabel(restarting) + '</button>'
      : '';
    if (!performance || (!action && (readiness === "idle" || readiness === ""))) {
      return "";
    }
    return '' +
      '<article class="list-card inline-card game-mode-telemetry-card" data-tone="' + escapeHtml(tone) + '">' +
        '<div class="inline-card-header">' +
          '<div><div class="metric-label">Frame rate counter</div><div class="router-inline-copy">' + escapeHtml(text(performance.message, "Shows once a game is running.")) + '</div></div>' +
          statusPill(label, tone) +
        '</div>' +
        '<div class="game-mode-telemetry-grid">' +
          '<div><span>Measured by</span><strong>' + escapeHtml(text(performance.fpsSource, performance.source)) + '</strong></div>' +
          '<div><span>Frame rate</span><strong>' + escapeHtml(formatFps(performance.fps)) + '</strong></div>' +
          '<div><span>Frame time</span><strong>' + escapeHtml(formatMs(performance.frameTimeMs)) + '</strong></div>' +
        '</div>' +
        (action ? '<div class="inline-actions game-mode-telemetry-actions">' + action + '</div>' : '') +
      '</article>';
  }

  function renderGameFocusScene(game, theme, system, performance, audio, network, env, introActive, performanceRestarting) {
    var gameName = text(game && game.name, "Game");
    var platform = text(game && game.platform, "Game");
    var sessionDuration = gameFocusSessionDurationMs(game);
    var session = gameFocusSessionText(game);
    var sessionStartedAt = text(game && (game.sessionStartedAt || game.startedAt), "");
    var tileLabel = gameFocusTileLabel(game);
    var artUrl = text(game && (game.artworkUrl || game.iconUrl), "");
    var performanceData = normalizeGamePerformancePayload(performance || {});
    var mainFps = nullableNumber(performanceData.fps);
    var frameDetail = gameFocusFrameDetail(performanceData);
    var adminAction = gameFocusCanFixFps(performanceData)
      ? '<button class="inline-button game-focus-admin" type="button" data-action="restart-game-admin">' + escapeHtml(gameFocusFpsAdminLabel(performanceRestarting)) + '</button>'
      : '';
    var source = text(game && game.source, platform);
    var audioData = normalizeAudioPayload(audio || {});
    var audioOutput = gameFocusAudioOutput(audioData);
    var audioName = compactAudioName(audioOutput && audioOutput.name);
    var audioState = audioData.muted ? "Muted" : Math.round(audioData.masterVolume) + "%";
    var micState = gameFocusMicState(audioData);
    var audioSessions = gameFocusAudioSessions(audioData, game);
    var networkData = network || {};
    var networkSummary = gameFocusNetworkSummary(networkData);
    var ping = networkSummary.ping;
    var pingLabel = networkSummary.pingLabel;
    var shellClass = "game-focus-shell" + (introActive ? " is-intro" : "");
    return '' +
      '<section class="' + shellClass + '" style="' + gameModeThemeStyle(theme) + '">' +
        '<div class="game-focus-wake" aria-hidden="true">' +
          '<strong>' + escapeHtml(gameName) + '</strong>' +
        '</div>' +
        '<header class="game-focus-topbar">' +
          '<div class="game-focus-identity">' +
            '<strong>' + escapeHtml(gameName) + '</strong>' +
            '<small>' + escapeHtml(platform + " - " + source) + '</small>' +
          '</div>' +
          '<button class="inline-button game-focus-home" type="button" data-action="game-face-home">Home</button>' +
        '</header>' +
        '<main class="game-focus-board">' +
          '<section class="game-focus-context">' +
            '<div class="game-focus-card game-focus-card--art">' +
              '<div class="game-focus-emblem">' + (artUrl
                ? '<img src="' + escapeHtml(artUrl) + '" alt="' + escapeHtml(gameName) + '" loading="lazy">'
                : '<span>' + escapeHtml(tileLabel) + '</span>') + '</div>' +
            '</div>' +
            '<div class="game-focus-card game-focus-card--session' + (sessionDuration >= GAME_FOCUS_TOUCH_GRASS_MS ? " is-touch-grass" : "") + '">' +
              '<div class="game-focus-session">' +
                '<span>Session</span>' +
                '<strong data-game-session-clock data-started-at="' + escapeHtml(sessionStartedAt) + '" data-duration-ms="' + escapeHtml(String(sessionDuration || 0)) + '">' + escapeHtml(session) + '</strong>' +
              '</div>' +
            '</div>' +
          '</section>' +
          '<section class="game-focus-metrics">' +
            renderGameFocusHudItem("FPS", gameFocusFpsValue(mainFps), frameDetail, gameFocusProgress(mainFps, 240), gameFocusLowTone(mainFps, 55, 30), "main-fps") +
            renderGameFocusHudItem("GPU", formatPercent(system && system.gpu), system && system.gpuTemp != null ? formatTemp(system.gpuTemp) : "3D engine", system && system.gpu, gameFocusLoadTone(system && system.gpu, 88, 96), "gpu") +
            renderGameFocusHudItem("CPU", formatPercent(system && system.cpu), system && system.cpuTemp != null ? formatTemp(system.cpuTemp) : "System", system && system.cpu, gameFocusLoadTone(system && system.cpu, 82, 94), "cpu") +
            renderGameFocusHudItem("RAM", formatPercent(system && system.ram), "Memory", system && system.ram, gameFocusLoadTone(system && system.ram, 82, 92), "ram") +
            renderGameFocusHudItem("Network", pingLabel, networkSummary.provider + " - " + networkSummary.detail, ping == null ? null : gameFocusProgress(80 - Math.min(ping, 80), 80), networkSummary.tone, "network") +
          '</section>' +
          '<aside class="game-focus-card game-focus-card--utility">' +
            '<div class="game-focus-mic-panel' + gameFocusToneClass(micState.tone) + '">' +
              '<div>' +
                '<span>Mic</span>' +
                '<strong data-game-mic-state>' + escapeHtml(micState.label) + '</strong>' +
                '<small data-game-mic-detail>' + escapeHtml(micState.detail) + '</small>' +
              '</div>' +
              '<button class="inline-button game-focus-mic-toggle" type="button" data-action="game-mic-mute" data-mic="' + micState.mode + '" aria-pressed="' + (micState.mode === "muted") + '" aria-label="' + escapeHtml(micState.button) + '"' + (micState.available ? "" : " disabled") + '>' + escapeHtml(micState.signal) + '</button>' +
            '</div>' +
            '<div class="game-focus-control-row">' +
              '<div class="game-focus-audio' + gameFocusToneClass(audioData.muted ? "warn" : "good") + '">' +
                '<span>Audio</span>' +
                '<strong>' + escapeHtml(audioState) + '</strong>' +
                '<small>' + escapeHtml(audioName) + '</small>' +
              '</div>' +
              '<button class="inline-button game-focus-mute" type="button" data-action="game-master-mute" aria-label="' + (audioData.muted ? "Unmute master audio" : "Mute master audio") + '">' + (audioData.muted ? "Unmute" : "Mute") + '</button>' +
            '</div>' +
            '<div class="game-focus-audio-list">' + renderGameFocusAudioRows(audioSessions, game) + '</div>' +
            adminAction +
          '</aside>' +
        '</main>' +
      '</section>';
  }

  function setGameFocusToneClass(node, baseClass, tone) {
    if (node) {
      node.className = baseClass + gameFocusToneClass(tone);
    }
  }

  function setGameFocusText(root, selector, value) {
    var node = root && root.querySelector ? root.querySelector(selector) : null;
    if (node) {
      node.textContent = value;
    }
  }

  function patchGameFocusMetric(container, metricId, value, detail, progress, tone) {
    var node = container.querySelector('[data-game-focus-metric="' + metricId + '"]');
    var progressNode;
    var progressValue = optionalNumber(progress);
    if (!node) {
      return;
    }

    setGameFocusToneClass(node, "game-focus-metric", tone);
    setGameFocusText(node, "[data-game-focus-value]", value);
    setGameFocusText(node, "[data-game-focus-detail]", detail || "");
    progressNode = node.querySelector("[data-game-focus-progress]");
    if (!progressNode) {
      return;
    }

    if (progressValue == null) {
      progressNode.hidden = true;
      progressNode.style.removeProperty("--metric-fill");
      return;
    }

    progressNode.hidden = false;
    progressNode.style.setProperty("--metric-fill", clamp(progressValue, 0, 100) + "%");
  }

  function patchGameFocusScene(container, game, theme, system, performance, audio, network, env, introActive, performanceRestarting) {
    var shell = container.querySelector(".game-focus-shell");
    var gameName = text(game && game.name, "Game");
    var platform = text(game && game.platform, "Game");
    var source = text(game && game.source, platform);
    var performanceData = normalizeGamePerformancePayload(performance || {});
    var mainFps = nullableNumber(performanceData.fps);
    var audioData = normalizeAudioPayload(audio || {});
    var audioOutput = gameFocusAudioOutput(audioData);
    var audioName = compactAudioName(audioOutput && audioOutput.name);
    var audioState = audioData.muted ? "Muted" : Math.round(audioData.masterVolume) + "%";
    var micState = gameFocusMicState(audioData);
    var audioSessions = gameFocusAudioSessions(audioData, game);
    var networkSummary = gameFocusNetworkSummary(network || {});
    var ping = networkSummary.ping;
    var utility = container.querySelector(".game-focus-card--utility");

    if (shell) {
      shell.classList.toggle("is-intro", Boolean(introActive));
      shell.setAttribute("style", gameModeThemeStyle(theme));
    }

    setGameFocusText(container, ".game-focus-wake strong", gameName);
    setGameFocusText(container, ".game-focus-identity strong", gameName);
    setGameFocusText(container, ".game-focus-identity small", platform + " - " + source);
    patchGameFocusMetric(container, "main-fps", gameFocusFpsValue(mainFps), gameFocusFrameDetail(performanceData), gameFocusProgress(mainFps, 240), gameFocusLowTone(mainFps, 55, 30));
    patchGameFocusMetric(container, "network", networkSummary.pingLabel, networkSummary.provider + " - " + networkSummary.detail, ping == null ? null : gameFocusProgress(80 - Math.min(ping, 80), 80), networkSummary.tone);
    patchGameFocusMetric(container, "gpu", formatPercent(system && system.gpu), system && system.gpuTemp != null ? formatTemp(system.gpuTemp) : "3D engine", system && system.gpu, gameFocusLoadTone(system && system.gpu, 88, 96));
    patchGameFocusMetric(container, "cpu", formatPercent(system && system.cpu), system && system.cpuTemp != null ? formatTemp(system.cpuTemp) : "System", system && system.cpu, gameFocusLoadTone(system && system.cpu, 82, 94));
    patchGameFocusMetric(container, "ram", formatPercent(system && system.ram), "Memory", system && system.ram, gameFocusLoadTone(system && system.ram, 82, 92));
    setGameFocusToneClass(container.querySelector(".game-focus-audio"), "game-focus-audio", audioData.muted ? "warn" : "good");
    setGameFocusText(container, ".game-focus-audio strong", audioState);
    setGameFocusText(container, ".game-focus-audio small", audioName);
    setGameFocusText(container, ".game-focus-mute", audioData.muted ? "Unmute" : "Mute");
    var masterMuteButton = container.querySelector(".game-focus-mute");
    if (masterMuteButton) {
      masterMuteButton.setAttribute("aria-label", audioData.muted ? "Unmute master audio" : "Mute master audio");
    }
    setGameFocusToneClass(container.querySelector(".game-focus-mic-panel"), "game-focus-mic-panel", micState.tone);
    setGameFocusText(container, "[data-game-mic-state]", micState.label);
    setGameFocusText(container, "[data-game-mic-detail]", micState.detail);
    setGameFocusText(container, ".game-focus-mic-toggle", micState.signal);
    var micButton = container.querySelector(".game-focus-mic-toggle");
    if (micButton) {
      micButton.disabled = !micState.available;
      micButton.setAttribute("aria-label", micState.button);
      micButton.setAttribute("aria-pressed", String(micState.mode === "muted"));
      micButton.setAttribute("data-mic", micState.mode);
    }

    var audioList = container.querySelector(".game-focus-audio-list");
    if (audioList) {
      patchStableDom(audioList, renderGameFocusAudioRows(audioSessions, game));
    }

    var adminButton = container.querySelector(".game-focus-admin");
    if (gameFocusCanFixFps(performanceData) && !adminButton && utility) {
      utility.insertAdjacentHTML("beforeend", '<button class="inline-button game-focus-admin" type="button" data-action="restart-game-admin">' + escapeHtml(gameFocusFpsAdminLabel(performanceRestarting)) + '</button>');
    } else if (!gameFocusCanFixFps(performanceData) && adminButton) {
      adminButton.remove();
    } else if (adminButton) {
      adminButton.textContent = gameFocusFpsAdminLabel(performanceRestarting);
    }
  }

  function renderGameModeProfilePanel(savedGame, game, profile, theme, steam, env) {
    var steamCount = steam && Array.isArray(steam.games) ? steam.games.length : 0;
    var activeGame = steam && steam.activeGame ? steam.activeGame : null;
    var gameName = activeGame ? activeGame.name : text(savedGame, game);
    var detail = activeGame
      ? "Running now. Theme applied automatically."
      : steamCount ? steamCount + " Steam games found" : "Steam scan ready";
    return '' +
      '<article class="product-control-panel game-mode-profile-panel" style="' + gameModeThemeStyle(theme) + '">' +
        '<div class="game-mode-profile-hero">' +
          '<div class="game-mode-profile-title">' +
            '<div class="metric-label">Active game</div>' +
            '<strong>' + escapeHtml(gameName) + '</strong>' +
            '<span>' + escapeHtml(detail) + '</span>' +
          '</div>' +
        '</div>' +
      '</article>';
  }

  function renderGameModeEndedPanel(activity) {
    var lastGame = activity && activity.lastGame ? activity.lastGame : null;
    if (!lastGame) {
      return "";
    }

    return '' +
      '<article class="product-control-panel game-mode-ended-panel">' +
        '<div>' +
          '<div class="metric-label">Session ended</div>' +
          '<strong>' + escapeHtml(text(lastGame.name, "Game")) + '</strong>' +
          '<span>' + escapeHtml(text(lastGame.platform, "Game") + " - " + text(activity.message, "Game closed.")) + '</span>' +
        '</div>' +
        '<div class="game-mode-ended-stats">' +
          '<div><span>Duration</span><strong>' + escapeHtml(formatDurationMs(lastGame.sessionDurationMs)) + '</strong></div>' +
          // Without an end time there is nothing to say, so no "Ended --".
          (activity.lastEndedAt ? '<div><span>Ended</span><strong>' + escapeHtml(formatAge(activity.lastEndedAt)) + '</strong></div>' : '') +
        '</div>' +
      '</article>';
  }

  function renderGameModeCandidatesPanel(activity) {
    var candidates = activity && Array.isArray(activity.candidates) ? activity.candidates : [];
    var visible = candidates.filter(function (candidate) {
      return candidate && candidate.confidence < 60 && candidate.canPin;
    }).slice(0, 3);
    if (!visible.length) {
      return "";
    }

    return '' +
      '<article class="product-control-panel game-mode-candidates-panel">' +
        '<div class="game-mode-candidates-head">' +
          '<div>' +
            '<div class="metric-label">Running app candidates</div>' +
            '<strong>Teach Game Mode</strong>' +
            '<span>Pin one if it should trigger the in-game layout next time.</span>' +
          '</div>' +
          statusPill(String(visible.length) + " found", "warn") +
        '</div>' +
        '<div class="game-mode-candidate-list">' + visible.map(function (candidate) {
          return '' +
            '<div class="game-mode-candidate-row">' +
              '<div>' +
                '<strong>' + escapeHtml(text(candidate.name, "Running app")) + '</strong>' +
                '<span>' + escapeHtml(text(candidate.platform, "Candidate") + " - " + text(candidate.reason, "Candidate")) + '</span>' +
              '</div>' +
              '<button class="inline-button" type="button" data-action="game-pin-candidate" data-candidate-id="' + escapeHtml(text(candidate.id, "")) + '">Treat as game</button>' +
            '</div>';
        }).join("") + '</div>' +
      '</article>';
  }

  function mountGameModeWidget(widget, container, env) {
    var cleanups = [];
    var playWeek = { at: 0, html: "" };
    var playLines = { at: 0, log: null };
    // Discord beside the running game: the last reading, when it was asked for, a hold while
    // the slider is moving, and the timer that spaces out what the host is told.
    var discord = { chat: null, askedAt: 0, holdUntil: 0, requestId: 0, sendTimer: 0, notice: "" };
    var state = {
      system: {},
      audio: normalizeAudioPayload({}),
      network: {},
      steam: normalizeSteamGamesPayload({}),
      activity: normalizeGameActivityPayload(env.gameActivity || {}),
      performance: normalizeGamePerformancePayload(env.gamePerformance || {}),
      statusText: "Loading",
      statusTone: "warn",
      steamStatusText: "Scanning",
      steamStatusTone: "warn",
      steamLaunchingId: "",
      longPressAppId: "",
      lastAutoThemeGameId: "",
      focusActiveGameId: "",
      focusIntroGameId: "",
      performanceRestarting: false,
      collectorTimings: [],
      interacting: false
    };
    var suppressNextSteamLaunchId = "";
    var longPressTimerId = 0;
    var focusIntroTimerId = 0;
    var sessionClockTimerId = 0;
    var longPressStartX = 0;
    var longPressStartY = 0;
    var longPressAppId = "";

    function displayRefreshRate(display) {
      return nullableNumber(display && (display.refreshRate != null ? display.refreshRate : display.fps));
    }

    function fpsProgress(value, ceiling) {
      var parsed = nullableNumber(value);
      return parsed == null ? null : clamp((parsed / (ceiling || 240)) * 100, 0, 100);
    }

    function shouldContinuePerformanceSession() {
      var status = text(state.performance && state.performance.status, "").toLowerCase();
      return status === "live" || status === "starting";
    }

    function clearFocusIntroTimer() {
      if (focusIntroTimerId) {
        window.clearTimeout(focusIntroTimerId);
        focusIntroTimerId = 0;
      }
    }

    function syncGameFocusIntro(activeGame) {
      var activeId = gameActivityId(activeGame);
      if (!activeId) {
        state.focusActiveGameId = "";
        state.focusIntroGameId = "";
        clearFocusIntroTimer();
        return;
      }

      if (state.focusActiveGameId === activeId) {
        return;
      }

      state.focusActiveGameId = activeId;
      state.focusIntroGameId = activeId;
      clearFocusIntroTimer();
      focusIntroTimerId = window.setTimeout(function () {
        if (state.focusIntroGameId === activeId) {
          state.focusIntroGameId = "";
          redraw();
        }
      }, 2300);
    }

    function updateGameSessionClock() {
      var nodes = container.querySelectorAll("[data-game-session-clock]");
      Array.prototype.forEach.call(nodes, function (node) {
        var startedAt = node.getAttribute("data-started-at") || "";
        var durationMs = optionalNumber(node.getAttribute("data-duration-ms")) || 0;
        var startedTime = startedAt ? new Date(startedAt).getTime() : NaN;
        var sessionCard = node.closest ? node.closest(".game-focus-card--session") : null;
        if (Number.isFinite(startedTime) && startedTime > 0) {
          durationMs = Math.max(0, Date.now() - startedTime);
        }
        node.textContent = gameFocusSessionDisplay(durationMs);
        if (sessionCard) {
          sessionCard.classList.toggle("is-touch-grass", durationMs >= GAME_FOCUS_TOUCH_GRASS_MS);
        }
      });
    }

    function startGameSessionClock() {
      updateGameSessionClock();
      if (sessionClockTimerId) {
        return;
      }

      sessionClockTimerId = window.setInterval(updateGameSessionClock, 1000);
    }

    var micHold = null;

    function stopGameSessionClock() {
      if (sessionClockTimerId) {
        window.clearInterval(sessionClockTimerId);
        sessionClockTimerId = 0;
      }
    }

    function redraw() {
      var savedGame = settingValue(env, "gameModeGame", "");
      var profile = activeGameModeProfile(env);
      var activeSteamGame = state.steam && state.steam.activeGame ? state.steam.activeGame : null;
      var activeGame = state.activity && state.activity.activeGame ? state.activity.activeGame : steamGameAsActivity(activeSteamGame);
      var profileTheme = activeGame ? themeForGame(activeGame, env) : gameModeProfileTheme(profile, env);
      var game = gameModeProfileName(profile, savedGame);
      var system = state.system || {};
      var activeGameId = gameActivityId(activeGame);
      var focusRenderId = activeGameId || text(activeGame && activeGame.name, "active-game");
      var introActive;
      var idleStatusPanels = renderGameModeEndedPanel(state.activity) + renderGameModeCandidatesPanel(state.activity);
      var frameRateCard = renderFrameRateCard(state.performance, state.performanceRestarting);
      var weekCard = activeGame ? "" : playWeekCard();
      syncGameFocusIntro(activeGame);
      introActive = Boolean(activeGameId && state.focusIntroGameId === activeGameId);

      if (activeGame) {
        if (container.getAttribute("data-game-focus-active-id") === focusRenderId
          && container.querySelector(".game-focus-shell")) {
          patchGameFocusScene(container, activeGame, profileTheme, system, state.performance, state.audio, state.network, env, introActive, state.performanceRestarting);
          container.setAttribute("data-game-focus-intro", introActive ? "1" : "0");
        } else {
          patchStableDom(container, renderGameFocusScene(
            activeGame,
            profileTheme,
            system,
            state.performance,
            state.audio,
            state.network,
            env,
            introActive,
            state.performanceRestarting
          ));
          container.setAttribute("data-game-focus-active-id", focusRenderId);
          container.setAttribute("data-game-focus-intro", introActive ? "1" : "0");
        }
        startGameSessionClock();
        syncDiscordRow();
        return;
      }

      stopGameSessionClock();
      container.removeAttribute("data-game-focus-active-id");
      container.removeAttribute("data-game-focus-intro");
      patchStableDom(container, '' +
        '<div class="inline-widget-shell product-shell game-mode-idle-shell">' +
          '<div class="game-mode-idle-grid">' +
            '<section class="game-mode-idle-top">' +
              '<div class="inline-grid inline-grid--4 game-mode-performance">' +
                metricCard("FPS", formatFps(state.performance.fps), text(state.performance.message, "Shows once a game is running."), fpsProgress(state.performance.fps, 240), "game-mode-metric--primary" + (formatFps(state.performance.fps) === "--" ? " game-mode-metric--idle" : "")) +
                metricCard("GPU", formatPercent(system.gpu), system.gpuTemp != null ? formatTemp(system.gpuTemp) : "3D engine", system.gpu) +
                metricCard("CPU", formatPercent(system.cpu), system.cpuTemp != null ? formatTemp(system.cpuTemp) : "System load", system.cpu) +
                metricCard("RAM", formatPercent(system.ram), "Memory", system.ram) +
              '</div>' +
            '</section>' +
            (frameRateCard ? '<section class="game-mode-idle-telemetry">' + frameRateCard + '</section>' : '') +
            (idleStatusPanels ? '<section class="game-mode-idle-notices">' + idleStatusPanels + '</section>' : '') +
            '<section class="game-mode-idle-launch">' +
              renderGameModeSteamPad(state.steam, state.steamStatusText, state.steamStatusTone, state.steamLaunchingId, state.longPressAppId, env, steamPlayedLine) +
            '</section>' +
            (weekCard ? '<section class="game-mode-idle-week">' + weekCard + '</section>' : '') +
          '</div>' +
      '</div>');
    }

    // The play log is read at most twice a minute; the card it feeds changes by the minute.
    function playWeekCard() {
      var now = Date.now();
      if (now - playWeek.at >= 30000) {
        playWeek.at = now;
        playWeek.html = "";
        try {
          var api = window.AuxoraPlayLog;
          if (api && typeof api.week === "function" && window.localStorage) {
            playWeek.html = renderPlayWeekCard(api.week(api.load(window.localStorage), now), api.formatDuration);
          }
        } catch (error) {
          playWeek.html = "";
        }
      }
      return playWeek.html;
    }

    // A shelf tile's second line. The play log is read at most every 30 seconds.
    function steamPlayedLine(game) {
      var now = Date.now();
      var api = window.AuxoraPlayLog;
      var stats = null;
      try {
        if (api && typeof api.summary === "function" && window.localStorage) {
          if (!playLines.log || now - playLines.at >= 30000) {
            playLines.at = now;
            playLines.log = api.load(window.localStorage);
          }
          stats = api.summary(playLines.log, "steam:" + game.appId, now);
        }
      } catch (error) {
        stats = null;
      }
      return steamTileLine(game, stats, now, api && api.formatDuration);
    }

    // The Discord row lives in the in-game screen's sound column and is kept by this function
    // alone, so the screen's own drawing and patching do not need to know about it.
    function syncDiscordRow() {
      var column = container.querySelector(".game-focus-card--utility");
      if (!column) {
        return;
      }
      var now = Date.now();
      if (now - discord.askedAt >= 4000 && now >= discord.holdUntil && env && env.bridgeOrigin) {
        discord.askedAt = now;
        var requestId = ++discord.requestId;
        requestJson(buildBridgeUrl(env, "/api/audio/chat-blend"), {}, 4000).then(function (payload) {
          if (requestId !== discord.requestId || Date.now() < discord.holdUntil) {
            return;
          }
          discord.chat = discordChatState(payload);
          syncDiscordRow();
        }, function () {});
      }

      var row = column.querySelector(".game-focus-discord");
      var chat = discord.chat;
      if (!chat) {
        if (row) {
          row.remove();
        }
        return;
      }
      if (!row) {
        row = document.createElement("div");
        row.className = "game-focus-discord";
        column.insertBefore(row, column.querySelector(".game-focus-audio-list"));
      }
      var kind = chat.kind + (discord.notice ? ":" + discord.notice : "");
      if (row.getAttribute("data-kind") !== kind) {
        row.setAttribute("data-kind", kind);
        row.setAttribute("data-state", chat.kind);
        row.innerHTML = renderDiscordRow(chat);
        if (discord.notice) {
          row.querySelector("small").textContent = discord.notice;
        }
        return;
      }
      if (chat.kind === "blend" && now >= discord.holdUntil) {
        var range = row.querySelector("[data-game-chat-blend]");
        if (Number(range.value) !== chat.position) {
          range.value = String(chat.position);
        }
        paintDiscordBlend(row, chat);
      }
    }

    function paintDiscordBlend(row, chat) {
      row.querySelector("[data-game-chat-game]").textContent = String(chat.game);
      row.querySelector("[data-game-chat-chat]").textContent = String(chat.chat);
      row.querySelector("[data-game-chat-blend]").setAttribute("aria-valuetext", "Game " + chat.game + " percent, Discord " + chat.chat + " percent");
    }

    // The numbers follow the thumb at once; the host is told at most every 150 ms while it
    // moves and once more when it is let go. Its readings are set aside for three seconds.
    function moveDiscordBlend(value, final) {
      var row = container.querySelector(".game-focus-discord");
      if (!row || !discord.chat || discord.chat.kind !== "blend") {
        return;
      }
      discord.chat = discordChatState({ other: "chat", available: true, position: Number(value) });
      discord.holdUntil = Date.now() + 3000;
      discord.requestId += 1;
      paintDiscordBlend(row, discord.chat);
      var send = function () {
        discord.sendTimer = 0;
        if (discord.chat && discord.chat.kind === "blend" && env && env.bridgeOrigin) {
          requestJson(buildBridgeUrl(env, "/api/audio/chat-blend"), { method: "POST", body: { position: discord.chat.position } }, 5000).then(function () {}, function () {});
        }
      };
      if (final) {
        window.clearTimeout(discord.sendTimer);
        send();
      } else if (!discord.sendTimer) {
        discord.sendTimer = window.setTimeout(send, 150);
      }
    }

    function openDiscord() {
      if (!env || !env.bridgeOrigin) {
        return;
      }
      requestJson(buildBridgeUrl(env, "/api/discord/open"), { method: "POST", body: {} }, 6000).then(function (payload) {
        discord.notice = payload && payload.opened === false ? text(payload.message, "Discord could not be opened.") : "";
        discord.askedAt = 0;
        syncDiscordRow();
      }, function () {
        discord.notice = "Discord could not be opened.";
        syncDiscordRow();
      });
    }

    function refreshGameModeSession(options) {
      options = options || {};
      return requestJson(buildBridgeUrl(env, "/api/game/session"), {
        method: "POST",
        body: {
          refresh: Boolean(options.refresh),
          steamRefresh: Boolean(options.steamRefresh),
          activityRefresh: Boolean(options.activityRefresh),
          performanceSession: options.performanceSession === true
        }
      }, 8000).then(function (payload) {
        var session = normalizeGameModeSessionPayload(payload);
        state.system = session.system;
        state.audio = session.audio;
        // A reading that was already on its way when the mic button was tapped must not undo the tap.
        if (micHold && Date.now() < micHold.until && state.audio) {
          state.audio.inputMuted = micHold.muted;
        }
        state.network = session.network;
        state.steam = session.steam;
        state.activity = session.activity;
        state.performance = session.performance;
        state.collectorTimings = session.collectorTimings;
        state.statusText = statusTextFromPayload(payload, session.status === "budget-warning" ? "Budget warning" : "Live");
        state.statusTone = session.status === "budget-warning" ? "warn" : statusToneFromPayload(payload, "live");
        state.steamStatusText = statusTextFromPayload(payload && payload.steam, state.steam.games.length ? "Ready" : "Setup");
        state.steamStatusTone = statusToneFromPayload(payload && payload.steam, state.steam.status);
        if (state.steam.activeGame && state.steam.activeGame.appId) {
          applyDetectedGameTheme(steamGameAsActivity(state.steam.activeGame));
        }
        if (state.activity.activeGame) {
          applyDetectedGameTheme(state.activity.activeGame);
        }
        if (!state.interacting) {
          redraw();
        }
      }, function (error) {
        state.statusText = error.message || "Unavailable";
        state.statusTone = "danger";
        state.steamStatusText = error.message || "Unavailable";
        state.steamStatusTone = "danger";
        if (!state.interacting) {
          redraw();
        }
      });
    }

    function applyGameTheme(game) {
      var theme = themeForGame(game, env);
      var dashboard = env.bridgeConfig && env.bridgeConfig.dashboard ? env.bridgeConfig.dashboard : {};
      var autoTune = settingValue(env, "gameModeAutoTune", dashboard.gameModeAutoTune === false ? "0" : "1") !== "0";
      var currentBudget = settingValue(env, "performanceBudget", dashboard.performanceBudget || "balanced");
      var preGameBudget = settingValue(env, "preGameBudget", "");
      var values = {
        gameModeProfile: theme.profileId,
        gameModeGame: theme.gameName,
        gameModeThemeId: theme.themeId,
        gameModeAccent: theme.accent,
        gameModeSecondary: theme.secondary,
        gameModeMood: theme.mood
      };

      if (!autoTune) {
        saveSettings(env, {
          gameModeProfile: "custom",
          gameModeGame: "",
          gameModeThemeId: "",
          gameModeAccent: "",
          gameModeSecondary: "",
          gameModeMood: ""
        });
        return;
      }

      if (autoTune) {
        if (currentBudget && currentBudget !== "game" && !preGameBudget) {
          values.preGameBudget = currentBudget;
        }
        values.performanceBudget = "game";
      }

      saveSettings(env, values);
    }

    function applyDetectedGameTheme(game) {
      var id = gameActivityId(game);
      if (!id || state.lastAutoThemeGameId === id) {
        return;
      }

      state.lastAutoThemeGameId = id;
      applyGameTheme(game);
    }

    function getSteamGame(appId) {
      return (state.steam.games || []).filter(function (entry) {
        return entry.appId === appId;
      })[0] || null;
    }

    function applySteamGameLook(appId, announce) {
      var game = getSteamGame(appId);
      if (!game) {
        return;
      }

      applyGameTheme(steamGameAsActivity(game));
      state.longPressAppId = game.appId;
      state.steamStatusText = "Theme applied";
      state.steamStatusTone = "good";
      if (announce) {
        emitTouchFeedback(env, "Game look applied");
      }
      redraw();
    }

    function launchSteamGame(appId) {
      var game = getSteamGame(appId);

      if (!game || state.steamLaunchingId) {
        return;
      }

      state.steamLaunchingId = game.appId;
      state.longPressAppId = "";
      state.steamStatusText = "Launching";
      state.steamStatusTone = "warn";
      redraw();

      requestJson(buildBridgeUrl(env, "/api/steam/games/launch"), {
        method: "POST",
        body: {
          appId: game.appId
        }
      }, 8000).then(function (payload) {
        applyGameTheme(steamGameAsActivity(game));
        state.steamLaunchingId = "";
        state.steamStatusText = text(payload.message, "Launched");
        state.steamStatusTone = "good";
        emitTouchFeedback(env, "Launching " + game.name);
        redraw();
        refreshGameModeSession({ activityRefresh: true, performanceSession: true });
      }, function (error) {
        state.steamLaunchingId = "";
        state.steamStatusText = error.message || "Launch failed";
        state.steamStatusTone = "danger";
        redraw();
      });
    }

    function toggleGameMasterMute() {
      requestJson(buildBridgeUrl(env, "/api/audio/master-mute"), {
        method: "POST",
        body: {
          muted: !state.audio.muted
        }
      }, 5000).then(function () {
        refreshGameModeSession();
      }, function () {
        refreshGameModeSession();
      });
    }

    // The button changes at once; the host's next reading confirms or corrects it.
    function toggleGameMicMute() {
      if (!state.audio.defaultInputDeviceId) {
        return;
      }

      var wanted = state.audio.inputMuted !== true;
      var settle = function () {
        micHold = null;
        refreshGameModeSession();
      };
      micHold = { muted: wanted, until: Date.now() + 6000 };
      state.audio.inputMuted = wanted;
      redraw();
      requestJson(buildBridgeUrl(env, "/api/audio/input-mute"), {
        method: "POST",
        body: {
          muted: wanted
        }
      }, 5000).then(settle, settle);
    }

    function toggleGameSessionMute(sessionId) {
      var session = state.audio.sessions.filter(function (entry) {
        return entry.id === sessionId;
      })[0];
      if (!session) {
        return;
      }

      requestJson(buildBridgeUrl(env, "/api/audio/session-mute"), {
        method: "POST",
        body: {
          sessionId: sessionId,
          muted: !session.muted
        }
      }, 5000).then(function () {
        refreshGameModeSession();
      }, function () {
        refreshGameModeSession();
      });
    }

    function pinGameCandidate(target) {
      requestJson(buildBridgeUrl(env, "/api/game/activity/pin"), {
        method: "POST",
        body: {
          id: String(target.getAttribute("data-candidate-id") || "")
        }
      }, 6000).then(function (payload) {
        state.statusText = text(payload && payload.message, "Game pinned");
        state.statusTone = "good";
        return refreshGameModeSession({ refresh: true, activityRefresh: true, performanceSession: true });
      }, function (error) {
        state.statusText = error.message || "Pin failed";
        state.statusTone = "danger";
        redraw();
      });
    }

    function restartHostAsAdmin() {
      if (state.performanceRestarting || !gameFocusCanFixFps(state.performance)) {
        return;
      }

      state.performanceRestarting = true;
      redraw();
      requestJson(buildBridgeUrl(env, state.performance.restartAsAdminEndpoint || "/api/system/restart-admin"), {
        method: "POST",
        body: {}
      }, 5000).then(function (payload) {
        state.performance.message = text(payload && payload.message, "Restarting Auxora as administrator.");
        redraw();
      }, function (error) {
        state.performanceRestarting = false;
        state.performance.message = error.message || "Elevated restart failed.";
        redraw();
      });
    }

    function clearSteamLongPress() {
      if (longPressTimerId) {
        window.clearTimeout(longPressTimerId);
        longPressTimerId = 0;
      }
      longPressAppId = "";
    }

    addListener(cleanups, container, "pointerdown", function (event) {
      var tile = event.target && event.target.closest ? event.target.closest(".game-mode-steam-tile") : null;
      if (!tile || state.steamLaunchingId) {
        return;
      }

      clearSteamLongPress();
      longPressAppId = String(tile.getAttribute("data-app-id") || "");
      longPressStartX = event.clientX;
      longPressStartY = event.clientY;
      state.interacting = true;
      longPressTimerId = window.setTimeout(function () {
        var appId = longPressAppId;
        clearSteamLongPress();
        if (!appId || state.steamLaunchingId) {
          return;
        }
        suppressNextSteamLaunchId = appId;
        state.interacting = false;
        applySteamGameLook(appId, true);
        window.setTimeout(function () {
          if (suppressNextSteamLaunchId === appId) {
            suppressNextSteamLaunchId = "";
          }
        }, 700);
      }, 560);
    }, { passive: true });

    addListener(cleanups, container, "pointermove", function (event) {
      if (!longPressTimerId) {
        return;
      }

      if (Math.abs(event.clientX - longPressStartX) > 14 || Math.abs(event.clientY - longPressStartY) > 14) {
        clearSteamLongPress();
      }
    }, { passive: true });

    addListener(cleanups, container, "pointerup", function () {
      state.interacting = false;
      clearSteamLongPress();
    }, { passive: true });

    addListener(cleanups, container, "pointercancel", function () {
      state.interacting = false;
      clearSteamLongPress();
    }, { passive: true });

    addListener(cleanups, container, "wheel", function (event) {
      var dock = event.target && event.target.closest ? event.target.closest(".game-mode-steam-dock") : null;
      var verticalDelta = Math.abs(event.deltaY) > Math.abs(event.deltaX) ? event.deltaY : 0;
      if (!dock || !verticalDelta || dock.scrollWidth <= dock.clientWidth) {
        return;
      }

      dock.scrollLeft += verticalDelta;
      event.preventDefault();
    }, { passive: false });

    addListener(cleanups, container, "click", function (event) {
      var target = event.target && event.target.closest ? event.target.closest("[data-action]") : null;
      var action = target ? target.getAttribute("data-action") : "";
      if (!target) {
        return;
      }

      if (action === "steam-refresh" && !state.steamLaunchingId) {
        state.steamStatusText = "Scanning";
        state.steamStatusTone = "warn";
        redraw();
        refreshGameModeSession({ refresh: true, steamRefresh: true, activityRefresh: true });
      } else if (action === "game-face-home") {
        if (env && typeof env.returnHomeFromGameFace === "function") {
          env.returnHomeFromGameFace();
        } else if (env && typeof env.selectWidget === "function") {
          env.selectWidget(env.gameFaceHomeWidget || "system", true);
        }
      } else if (action === "game-master-mute") {
        toggleGameMasterMute();
      } else if (action === "game-mic-mute") {
        toggleGameMicMute();
      } else if (action === "game-session-mute") {
        toggleGameSessionMute(String(target.getAttribute("data-session-id") || ""));
      } else if (action === "discord-open") {
        openDiscord();
      } else if (action === "game-pin-candidate") {
        pinGameCandidate(target);
      } else if (action === "restart-game-admin") {
        restartHostAsAdmin();
      } else if (action === "steam-theme") {
        applySteamGameLook(String(target.getAttribute("data-app-id") || ""), true);
      } else if (action === "steam-launch") {
        var appId = String(target.getAttribute("data-app-id") || "");
        if (suppressNextSteamLaunchId === appId) {
          suppressNextSteamLaunchId = "";
          return;
        }
        launchSteamGame(appId);
      }
    });

    addListener(cleanups, container, "input", function (event) {
      if (event.target && event.target.hasAttribute && event.target.hasAttribute("data-game-chat-blend")) {
        moveDiscordBlend(event.target.value, false);
      }
    });
    addListener(cleanups, container, "change", function (event) {
      if (event.target && event.target.hasAttribute && event.target.hasAttribute("data-game-chat-blend")) {
        moveDiscordBlend(event.target.value, true);
      }
    });

    var gameModeLoop = createTimerLoop(function () {
      return refreshGameModeSession({ performanceSession: shouldContinuePerformanceSession() });
    }, 2500, function () {
      return state.interacting;
    });
    redraw();
    gameModeLoop.start();
    return {
      refresh: function () {
        return gameModeLoop.refresh();
      },
      destroy: function () {
        clearSteamLongPress();
        gameModeLoop.destroy();
        stopGameSessionClock();
        clearFocusIntroTimer();
        runCleanups(cleanups);
        patchStableDom(container, "");
      }
    };
  }


  if (typeof runtime.registerHelpers === "function") {
    runtime.registerHelpers({ renderFrameRateCard: renderFrameRateCard, renderGameFocusScene: renderGameFocusScene, renderPlayWeekCard: renderPlayWeekCard, steamTileLine: steamTileLine, renderGameModeSteamPad: renderGameModeSteamPad, discordChatState: discordChatState, renderDiscordRow: renderDiscordRow });
  }

  runtime.registerRenderer("game-mode", mountGameModeWidget);
}());
