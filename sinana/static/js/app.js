let installPrompt = null;
const installButtons = () => [document.getElementById("install-app"), document.getElementById("install-app-inline")].filter(Boolean);
window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  installPrompt = event;
  installButtons().forEach(button => button.hidden = false);
});
installButtons().forEach(button => button.addEventListener("click", async () => {
  if (!installPrompt) {
    alert("На iPhone: нажмите «Поделиться» → «На экран Домой». На компьютере используйте значок установки в адресной строке браузера.");
    return;
  }
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  installButtons().forEach(item => item.hidden = true);
}));
document.getElementById("menu-toggle")?.addEventListener("click", () => document.body.classList.toggle("menu-open"));
document.querySelectorAll(".sidebar a").forEach(link => link.addEventListener("click", () => document.body.classList.remove("menu-open")));
if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js", {scope: "/"}));

document.querySelectorAll("[data-address-form]").forEach(form => {
  const field = role => form.querySelector(`[data-address-role="${role}"]`);
  const endpoint = form.dataset.suggestionsUrl;
  const status = form.querySelector("[data-suggestions-status]");
  const defaultStatus = status?.textContent;
  let timer;

  const applySuggestion = item => {
    if (item.region) field("region").value = item.region;
    if (item.locality) field("locality").value = item.locality;
    if (item.address) field("address").value = item.address;
    ["latitude", "longitude", "fias_id", "kladr_id"].forEach(role => {
      if (item[role] !== null && item[role] !== undefined && item[role] !== "") field(role).value = item[role];
    });
  };

  const load = async (input, exact = false) => {
    const role = input.dataset.addressRole;
    const raw = input.value.trim();
    const query = role === "address" ? `${field("locality").value} ${raw}`.trim() : raw;
    const list = form.querySelector(`[data-suggestions-for="${role}"]`);
    if (query.length < 2) { list.replaceChildren(); return []; }
    const params = new URLSearchParams({q: query, kind: role, region: field("region").value});
    if (exact) params.set("exact", "1");
    try {
      const response = await fetch(`${endpoint}?${params}`, {headers: {Accept: "application/json"}});
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (status) status.textContent = payload.error || "Не удалось загрузить подсказки адреса.";
        return [];
      }
      if (status) status.textContent = defaultStatus;
      return payload.items || [];
    } catch (_error) {
      if (status) status.textContent = "Нет связи с сервисом адресных подсказок.";
      return [];
    }
  };

  [field("locality"), field("address")].forEach(input => input?.addEventListener("input", () => {
    ["latitude", "longitude", "fias_id", "kladr_id"].forEach(role => field(role).value = "");
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const list = form.querySelector(`[data-suggestions-for="${input.dataset.addressRole}"]`);
      const items = await load(input);
      list.replaceChildren(...items.map(item => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = item.value;
        button.addEventListener("click", async () => {
          applySuggestion(item);
          list.replaceChildren();
          if (input.dataset.addressRole === "address") {
            input.value = item.value;
            const exact = await load(input, true);
            applySuggestion(exact[0] || item);
          }
        });
        return button;
      }));
    }, 250);
  }));

  document.addEventListener("click", event => {
    if (!form.contains(event.target)) form.querySelectorAll(".suggestions").forEach(list => list.replaceChildren());
  });
});

document.querySelectorAll("[data-customer-filter]").forEach(form => {
  const query = form.querySelector("[data-customer-query]");
  const rows = [...form.querySelectorAll("[data-customer-row]")];
  const empty = form.querySelector("[data-customer-empty]");
  const normalize = value => value.toLocaleLowerCase("ru-RU").replaceAll("ё", "е").trim();
  query?.addEventListener("input", () => {
    const needle = normalize(query.value);
    let visible = 0;
    rows.forEach(row => {
      const matches = normalize(row.dataset.customerSearch || "").includes(needle);
      row.hidden = !matches;
      if (matches) visible += 1;
    });
    if (empty) empty.hidden = visible !== 0;
  });
});

document.querySelectorAll("[data-product-filter]").forEach(form => {
  const query = form.querySelector("[data-product-query]");
  const rows = [...form.querySelectorAll("[data-product-row]")];
  const empty = form.querySelector("[data-product-empty]");
  const normalize = value => value.toLocaleLowerCase("ru-RU").replaceAll("ё", "е").trim();
  query?.addEventListener("input", () => {
    const needle = normalize(query.value);
    let visible = 0;
    rows.forEach(row => {
      const matches = normalize(row.dataset.productSearch || "").includes(needle);
      row.hidden = !matches;
      if (matches) visible += 1;
    });
    if (empty) empty.hidden = visible !== 0;
  });
});

document.querySelectorAll("[data-order-filter]").forEach(container => {
  const query = container.querySelector("[data-order-query]");
  const rows = [...container.querySelectorAll("[data-order-row]")];
  const empty = container.querySelector("[data-order-empty]");
  const normalize = value => value.toLocaleLowerCase("ru-RU").replaceAll("ё", "е").trim();
  query?.addEventListener("input", () => {
    const needle = normalize(query.value);
    let visible = 0;
    rows.forEach(row => {
      const matches = normalize(row.dataset.orderSearch || "").includes(needle);
      row.hidden = !matches;
      if (matches) visible += 1;
    });
    if (empty) empty.hidden = visible !== 0;
  });
});
