const STORAGE_KEYS = {
  memory: "luau_studio_memory_v1",
  versions: "luau_studio_versions_v1",
  config: "luau_studio_config_v1",
  code: "luau_studio_current_code_v1",
};

const DEFAULT_MEMORY = [
  {
    id: "m1",
    title: "UI curat și aerisit",
    rule: "Folosește nume clare (MainFrame, TopBar, ContentList), UIListLayout/UIGridLayout, UIPadding și UICorner fără haos vizual.",
  },
  {
    id: "m2",
    title: "Luau defensiv fără erori",
    rule: "Verifică nil și WaitForChild/FindFirstChild, evită variabilele nedeclarate și păstrează logica modulară.",
  },
  {
    id: "m3",
    title: "Decodare cereri vagi",
    rule: "Alege cea mai curată soluție direct din cererile scurte/vagi și notează presupunerile pe scurt la final.",
  },
];

const DEFAULT_CODE = `--!strict
local Players = game:GetService("Players")

local player = Players.LocalPlayer
if not player then
	return
end

local playerGui = player:WaitForChild("PlayerGui") :: PlayerGui

local existing = playerGui:FindFirstChild("CleanShopGui")
if existing then
	existing:Destroy()
end

local screenGui = Instance.new("ScreenGui")
screenGui.Name = "CleanShopGui"
screenGui.ResetOnSpawn = false
screenGui.Parent = playerGui

local mainFrame = Instance.new("Frame")
mainFrame.Name = "MainFrame"
mainFrame.Size = UDim2.fromOffset(320, 220)
mainFrame.Position = UDim2.fromScale(0.5, 0.5)
mainFrame.AnchorPoint = Vector2.new(0.5, 0.5)
mainFrame.BackgroundColor3 = Color3.fromRGB(22, 25, 32)
mainFrame.BorderSizePixel = 0
mainFrame.Parent = screenGui

local corner = Instance.new("UICorner")
corner.CornerRadius = UDim.new(0, 10)
corner.Parent = mainFrame

local padding = Instance.new("UIPadding")
padding.PaddingTop = UDim.new(0, 14)
padding.PaddingBottom = UDim.new(0, 14)
padding.PaddingLeft = UDim.new(0, 14)
padding.PaddingRight = UDim.new(0, 14)
padding.Parent = mainFrame

local layout = Instance.new("UIListLayout")
layout.Padding = UDim.new(0, 10)
layout.SortOrder = Enum.SortOrder.LayoutOrder
layout.Parent = mainFrame

local titleLabel = Instance.new("TextLabel")
titleLabel.Name = "TitleLabel"
titleLabel.Size = UDim2.new(1, 0, 0, 28)
titleLabel.BackgroundTransparency = 1
titleLabel.Text = "SHOP"
titleLabel.TextColor3 = Color3.fromRGB(238, 241, 246)
titleLabel.TextXAlignment = Enum.TextXAlignment.Left
titleLabel.Font = Enum.Font.GothamBold
titleLabel.TextSize = 16
titleLabel.LayoutOrder = 1
titleLabel.Parent = mainFrame

local buyButton = Instance.new("TextButton")
buyButton.Name = "BuyButton"
buyButton.Size = UDim2.new(1, 0, 0, 40)
buyButton.BackgroundColor3 = Color3.fromRGB(59, 130, 246)
buyButton.TextColor3 = Color3.fromRGB(255, 255, 255)
buyButton.Font = Enum.Font.GothamBold
buyButton.TextSize = 13
buyButton.Text = "UPGRADE (+10)"
buyButton.AutoButtonColor = true
buyButton.LayoutOrder = 2
buyButton.Parent = mainFrame

local btnCorner = Instance.new("UICorner")
btnCorner.CornerRadius = UDim.new(0, 8)
btnCorner.Parent = buyButton

local coins = 0
local statusLabel = Instance.new("TextLabel")
statusLabel.Name = "StatusLabel"
statusLabel.Size = UDim2.new(1, 0, 0, 24)
statusLabel.BackgroundTransparency = 1
statusLabel.Text = "Coins: 0"
statusLabel.TextColor3 = Color3.fromRGB(154, 163, 178)
statusLabel.TextXAlignment = Enum.TextXAlignment.Left
statusLabel.Font = Enum.Font.GothamMedium
statusLabel.TextSize = 13
statusLabel.LayoutOrder = 3
statusLabel.Parent = mainFrame

buyButton.Activated:Connect(function()
	coins += 10
	statusLabel.Text = "Coins: " .. tostring(coins)
end)
`;

let state = {
  mode: "BUILD",
  memory: loadJson(STORAGE_KEYS.memory, DEFAULT_MEMORY),
  versions: loadJson(STORAGE_KEYS.versions, []),
  config: loadJson(STORAGE_KEYS.config, {
    mcpUrl: "",
    webEndpoint: "",
    llmUrl: "",
    model: "default-model",
  }),
  extractedContext: "",
};

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignora erorile de stocare locala
  }
}

// Elemente DOM
const modeButtons = document.querySelectorAll(".mode-btn");
const activeModeBadge = document.getElementById("activeModeBadge");
const promptInput = document.getElementById("promptInput");
const codeEditor = document.getElementById("codeEditor");
const assumptionsBox = document.getElementById("assumptionsBox");
const memoryList = document.getElementById("memoryList");
const versionsList = document.getElementById("versionsList");
const auditBanner = document.getElementById("auditBanner");
const netContextBox = document.getElementById("netContextBox");
const mcpStatus = document.getElementById("mcpStatus");
const mcpLogBox = document.getElementById("mcpLogBox");
const settingsModal = document.getElementById("settingsModal");

codeEditor.value = localStorage.getItem(STORAGE_KEYS.code) || DEFAULT_CODE;

function setMode(newMode) {
  state.mode = newMode;
  activeModeBadge.textContent = `MOD: ${newMode}`;
  modeButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.mode === newMode);
  });
}

modeButtons.forEach((btn) => {
  btn.addEventListener("click", () => setMode(btn.dataset.mode));
});

function renderMemory() {
  memoryList.innerHTML = "";
  state.memory.forEach((item) => {
    const li = document.createElement("li");
    li.className = "list-card";
    li.innerHTML = `
      <div>
        <div class="list-card-title">${escapeHtml(item.title)}</div>
        <div class="list-card-sub">${escapeHtml(item.rule)}</div>
      </div>
      <button class="mini-btn danger" title="Șterge">x</button>
    `;
    li.querySelector("button").addEventListener("click", () => {
      state.memory = state.memory.filter((m) => m.id !== item.id);
      saveJson(STORAGE_KEYS.memory, state.memory);
      renderMemory();
    });
    memoryList.appendChild(li);
  });
}

function renderVersions() {
  versionsList.innerHTML = "";
  if (!state.versions.length) {
    versionsList.innerHTML = `<li class="list-card"><div class="list-card-sub">Nicio versiune salvată încă.</div></li>`;
    return;
  }

  state.versions.forEach((ver) => {
    const li = document.createElement("li");
    li.className = "list-card";
    li.innerHTML = `
      <div>
        <div class="list-card-title">${escapeHtml(ver.label)}</div>
        <div class="list-card-sub">${escapeHtml(ver.time)}</div>
      </div>
      <button class="mini-btn">Încarcă</button>
    `;
    li.querySelector("button").addEventListener("click", () => {
      codeEditor.value = ver.code;
      localStorage.setItem(STORAGE_KEYS.code, ver.code);
      runAudit();
    });
    versionsList.appendChild(li);
  });
}

function saveVersion(labelText) {
  const code = codeEditor.value;
  const now = new Date().toLocaleTimeString("ro-RO", { hour: "2-digit", minute: "2-digit" });
  state.versions.unshift({
    id: String(Date.now()),
    label: labelText || `v${state.versions.length + 1} (${state.mode})`,
    time: now,
    code,
  });
  state.versions = state.versions.slice(0, 20);
  saveJson(STORAGE_KEYS.versions, state.versions);
  renderVersions();
}

function runAudit() {
  const code = codeEditor.value || "";
  const issues = [];

  if (!code.includes("WaitForChild") && !code.includes("FindFirstChild")) {
    issues.push("Lipsesc verificări WaitForChild / FindFirstChild la instanțe");
  }
  if (!code.includes("UIListLayout") && !code.includes("UIGridLayout") && code.includes("Instance.new")) {
    issues.push("Nu s-a detectat UIListLayout / UIGridLayout pentru aliniere curată");
  }
  if (code.includes("TODO") || code.includes("placeholder") || code.includes("...")) {
    issues.push("Există marcaje nefinalizate (TODO / placeholder / ...)");
  }

  if (issues.length === 0) {
    auditBanner.className = "audit-box ok";
    auditBanner.textContent = "Audit OK: structură curată, verificări prezente, fără marcaje incomplete.";
  } else {
    auditBanner.className = "audit-box warn";
    auditBanner.textContent = "Atenție la audit: " + issues.join(" • ") + ".";
  }
}

function interpretVagueIntent(raw) {
  const text = (raw || "").toLowerCase();
  const inferred = [];

  if (text.includes("shop") || text.includes("bani") || text.includes("coins") || text.includes("upgrade")) {
    inferred.push("Panou shop minimalist cu balanță și acțiune clară de upgrade");
  }
  if (text.includes("meniu") || text.includes("setari") || text.includes("hud")) {
    inferred.push("Interfață curată, aerisită, cu ierarhie clară și fără elemente aglomerate");
  }
  if (!inferred.length) {
    inferred.push("UI/prototip Roblox curat, minimalist, cu layout ordonat și logică Luau sigură");
  }

  return inferred.join("; ");
}

function buildSystemPrompt() {
  const memText = state.memory.map((m) => `- ${m.title}: ${m.rule}`).join("\n");
  const ctxText = state.extractedContext ? `\nContext extras din net/browser:\n${state.extractedContext}` : "";

  return [
    "Ești un arhitect de UI Roblox și inginer Luau.",
    "Generează UI curat, minimalist, ordonat, fără haos vizual și cod Luau fără erori.",
    "Dacă cererea e vagă sau scurtă, alege direct cea mai bună soluție și notează presupunerile la final.",
    "Reguli salvate din memorie:\n" + memText,
    ctxText,
  ].join("\n\n");
}

async function handleGenerate() {
  const userReq = promptInput.value.trim();
  const intentSummary = interpretVagueIntent(userReq || "UI curat și scriptat");

  // Dacă este configurat un endpoint LLM live, îl folosim; altfel rafinăm inteligent codul curent
  if (state.config.llmUrl) {
    try {
      const res = await fetch(state.config.llmUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: state.config.model || "default-model",
          messages: [
            { role: "system", content: buildSystemPrompt() },
            {
              role: "user",
              content: `Mod: ${state.mode}\nCerere: ${userReq || intentSummary}\nCod existent:\n${codeEditor.value}`,
            },
          ],
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const content = data?.choices?.[0]?.message?.content || "";
        if (content) {
          const luaMatch = content.match(/```(?:lua|luau)?\s*([\s\S]*?)```/i);
          codeEditor.value = luaMatch ? luaMatch[1].trim() : content.trim();
          localStorage.setItem(STORAGE_KEYS.code, codeEditor.value);
          assumptionsBox.value =
            `Intenție dedusă: ${intentSummary}\nPlasare: StarterPlayerScripts (LocalScript) sau StarterGui.\nTestare: apasă Play în Studio și verifică Output.`;
          runAudit();
          return;
        }
      }
    } catch {
      // Cade curat pe modul local dacă endpoint-ul extern nu răspunde
    }
  }

  // Mod local determinist: păstrează baza curată și actualizează titlul / acțiunea conform cererii
  const cleanTitle = userReq
    ? userReq.slice(0, 28).toUpperCase()
    : "CLEAN MODULE";

  let updated = codeEditor.value;
  if (state.mode === "UPDATE" || state.mode === "BUILD") {
    updated = updated.replace(/titleLabel\.Text = "[^"]*"/, `titleLabel.Text = "${escapeLuaString(cleanTitle)}"`);
  }

  codeEditor.value = updated;
  localStorage.setItem(STORAGE_KEYS.code, updated);
  assumptionsBox.value =
    `Intenție dedusă: ${intentSummary}\nPresupuneri: layout vertical curat, verificare WaitForChild/FindFirstChild, fără suprapuneri.\nPași: pune LocalScript în StarterPlayerScripts și apasă Play.`;
  runAudit();
}

// Căutare pe net & extragere curată
document.getElementById("searchNetBtn").addEventListener("click", async () => {
  const q = document.getElementById("searchQueryInput").value.trim();
  if (!q) return;

  if (state.config.webEndpoint) {
    try {
      const url = `${state.config.webEndpoint.replace(/\/+$/, "")}/search?q=${encodeURIComponent(q)}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        const summary = (data.summary || data.text || JSON.stringify(data)).slice(0, 1200);
        state.extractedContext = summary;
        netContextBox.textContent = summary;
        return;
      }
    } catch {
      // Fallback mai jos
    }
  }

  const fallbackNote = `Notă căutare ("${q}"): pentru UI Roblox curat și fără erori, folosește UIListLayout/UIGridLayout, UIPadding, UICorner și verificări WaitForChild/FindFirstChild înainte de accesarea instanțelor.`;
  state.extractedContext = fallbackNote;
  netContextBox.textContent = fallbackNote;
});

document.getElementById("extractUrlBtn").addEventListener("click", async () => {
  const targetUrl = document.getElementById("pageUrlInput").value.trim();
  if (!targetUrl) return;

  if (state.config.webEndpoint) {
    try {
      const url = `${state.config.webEndpoint.replace(/\/+$/, "")}/extract?url=${encodeURIComponent(targetUrl)}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        const cleanText = (data.cleanText || data.text || "").replace(/\s+/g, " ").trim().slice(0, 1400);
        state.extractedContext = cleanText || "Pagină extrasă fără conținut text util.";
        netContextBox.textContent = state.extractedContext;
        return;
      }
    } catch {
      // Fallback direct dacă CORS permite
    }
  }

  try {
    const resp = await fetch(targetUrl);
    const html = await resp.text();
    const doc = new DOMParser().parseFromString(html, "text/html");
    doc.querySelectorAll("script, style, nav, footer, aside, noscript").forEach((el) => el.remove());
    const cleanText = (doc.body?.innerText || "").replace(/\s+/g, " ").trim().slice(0, 1400);
    state.extractedContext = cleanText || "Nu s-a putut extrage text curat din pagină.";
    netContextBox.textContent = state.extractedContext;
  } catch {
    netContextBox.textContent =
      "Browserul a blocat citirea directă (CORS) sau lipsește endpoint-ul web. Poți lipi aici direct notițele/codul relevant.";
  }
});

// MCP Bridge
document.getElementById("testMcpBtn").addEventListener("click", async () => {
  const mcpUrl = state.config.mcpUrl.trim();
  if (!mcpUrl) {
    mcpStatus.textContent = "MCP: Offline";
    mcpStatus.className = "status-pill offline";
    mcpLogBox.textContent = "Setează URL-ul MCP Bridge din Config pentru a testa conexiunea.";
    return;
  }

  try {
    const res = await fetch(mcpUrl, { method: "GET" });
    if (res.ok) {
      mcpStatus.textContent = "MCP: Connected";
      mcpStatus.className = "status-pill online";
      mcpLogBox.textContent = `Conectat cu succes la MCP Bridge (${mcpUrl}).`;
    } else {
      throw new Error(`HTTP ${res.status}`);
    }
  } catch (err) {
    mcpStatus.textContent = "MCP: Offline";
    mcpStatus.className = "status-pill offline";
    mcpLogBox.textContent = `Nu s-a putut conecta la ${mcpUrl} (${err.message}).`;
  }
});

document.getElementById("mcpSendFileBtn").addEventListener("click", async () => {
  const filePath = document.getElementById("mcpFilePathInput").value.trim() || "src/ui/GeneratedUI.client.lua";
  const mcpUrl = state.config.mcpUrl.trim();

  if (!mcpUrl) {
    mcpLogBox.textContent = `Pregătit pentru MCP -> ${filePath}. Adaugă URL-ul MCP în Config pentru scriere directă.`;
    return;
  }

  try {
    const res = await fetch(mcpUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tool: "write_file",
        path: filePath,
        content: codeEditor.value,
      }),
    });
    const txt = await res.text();
    mcpLogBox.textContent = `MCP răspuns (${res.status}) pentru ${filePath}: ${txt.slice(0, 400)}`;
  } catch (err) {
    mcpLogBox.textContent = `Eroare la trimiterea către MCP: ${err.message}`;
  }
});

// Memorie & versiuni
document.getElementById("addLessonBtn").addEventListener("click", () => {
  const rule = prompt("Scrie o regulă sau lecție scurtă de păstrat în memorie:");
  if (!rule || !rule.trim()) return;
  state.memory.unshift({
    id: String(Date.now()),
    title: "Lecție salvată",
    rule: rule.trim(),
  });
  saveJson(STORAGE_KEYS.memory, state.memory);
  renderMemory();
});

document.getElementById("learnFromOutputBtn").addEventListener("click", () => {
  const hasGuards = codeEditor.value.includes("WaitForChild") || codeEditor.value.includes("FindFirstChild");
  const hasLayout = codeEditor.value.includes("UIListLayout") || codeEditor.value.includes("UIGridLayout");
  state.memory.unshift({
    id: String(Date.now()),
    title: "Pattern verificat din cod",
    rule: `Guards: ${hasGuards ? "DA" : "NU"}, Layout ordonat: ${hasLayout ? "DA" : "NU"}. Păstrează structura curată și fără erori.`,
  });
  state.memory = state.memory.slice(0, 30);
  saveJson(STORAGE_KEYS.memory, state.memory);
  renderMemory();
});

document.getElementById("saveVersionBtn").addEventListener("click", () => saveVersion());

document.getElementById("clearVersionsBtn").addEventListener("click", () => {
  state.versions = [];
  saveJson(STORAGE_KEYS.versions, state.versions);
  renderVersions();
});

document.getElementById("generateBtn").addEventListener("click", handleGenerate);
document.getElementById("auditBtn").addEventListener("click", runAudit);

document.getElementById("copyCodeBtn").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(codeEditor.value);
  } catch {
    codeEditor.select();
    document.execCommand("copy");
  }
});

codeEditor.addEventListener("input", () => {
  localStorage.setItem(STORAGE_KEYS.code, codeEditor.value);
});

// Modal Config
document.getElementById("openSettingsBtn").addEventListener("click", () => {
  document.getElementById("cfgMcpUrl").value = state.config.mcpUrl || "";
  document.getElementById("cfgWebEndpoint").value = state.config.webEndpoint || "";
  document.getElementById("cfgLlmUrl").value = state.config.llmUrl || "";
  document.getElementById("cfgModel").value = state.config.model || "default-model";
  settingsModal.showModal();
});

document.getElementById("closeSettingsBtn").addEventListener("click", () => settingsModal.close());

document.getElementById("saveSettingsBtn").addEventListener("click", () => {
  state.config = {
    mcpUrl: document.getElementById("cfgMcpUrl").value.trim(),
    webEndpoint: document.getElementById("cfgWebEndpoint").value.trim(),
    llmUrl: document.getElementById("cfgLlmUrl").value.trim(),
    model: document.getElementById("cfgModel").value.trim() || "default-model",
  };
  saveJson(STORAGE_KEYS.config, state.config);
  settingsModal.close();
});

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function escapeLuaString(str) {
  return String(str).replaceAll("\\", "\\\\").replaceAll('"', '\\"');
}

renderMemory();
renderVersions();
runAudit();