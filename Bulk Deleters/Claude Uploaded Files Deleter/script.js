
(() => {
  // Claude Uploaded Files - Bulk Manager
  // Run on Claude's Settings > Privacy > Uploaded files page.

  if (window.__claudeFileManager) {
    window.__claudeFileManager.remove();
  }

  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  const visible = el => el && el.getClientRects().length > 0;
  const normalise = s => (s || "").replace(/\s+/g, " ").trim();

  const getDialog = () =>
    [...document.querySelectorAll('[role="dialog"]')]
      .find(d => visible(d) &&
        d.getAttribute("data-perf-screen") === "data-privacy-controls");

  const getRows = () => {
    const dialog = getDialog();
    if (!dialog) return [];

    return [...dialog.querySelectorAll("tr")].filter(row =>
      row.querySelector('button[aria-label^="Delete "]')
    );
  };

  const getDetails = row => {
    const button = row.querySelector('button[aria-label^="Delete "]');
    const cells = [...row.querySelectorAll("td")]
      .map(td => normalise(td.innerText));

    return {
      filename: button?.getAttribute("aria-label")
        ?.replace(/^Delete /, ""),
      cells,
      signature: JSON.stringify(cells)
    };
  };

  const root = document.createElement("div");
  root.id = "claude-file-manager";
  root.style.cssText = `
    position:fixed;top:20px;right:20px;width:390px;
    max-height:85vh;z-index:2147483647;
    background:#171717;color:#f5f5f5;
    border:1px solid #555;border-radius:12px;
    box-shadow:0 8px 35px #0009;
    font:13px/1.45 Arial,sans-serif;
    display:flex;flex-direction:column;
  `;

  root.innerHTML = `
    <div style="padding:13px;border-bottom:1px solid #444">
      <div style="display:flex;justify-content:space-between">
        <strong style="font-size:16px">Claude File Manager</strong>
        <button data-action="close">✕</button>
      </div>
      <div id="cf-status" style="color:#bbb;margin-top:6px">
        Ready. Scan to load uploaded files.
      </div>
    </div>

    <div style="padding:10px;display:flex;gap:6px;flex-wrap:wrap">
      <button data-action="scan">Scan all files</button>
      <button data-action="select">Select all</button>
      <button data-action="clear">Clear selection</button>
    </div>

    <div style="padding:0 10px 8px">
      <input id="cf-search" placeholder="Search filenames, dates, sizes..."
        style="box-sizing:border-box;width:100%;padding:9px;
        border-radius:6px;border:1px solid #555;
        background:#252525;color:white">
    </div>

    <div style="padding:0 10px 8px;color:#bbb">
      <span id="cf-count">0 files scanned</span>
      · <span id="cf-selected">0 selected</span>
    </div>

    <div id="cf-list" style="overflow:auto;flex:1;min-height:100px;
      max-height:42vh;padding:0 10px"></div>

    <div style="padding:10px;border-top:1px solid #444">
      <button data-action="delete"
        style="background:#a83232;color:white;padding:10px;
        border:0;border-radius:6px;width:100%;font-weight:bold">
        Delete selected files
      </button>
      <button data-action="stop"
        style="margin-top:7px;width:100%;padding:8px">
        Stop deletion
      </button>
      <div id="cf-log" style="margin-top:8px;color:#bbb;
        max-height:90px;overflow:auto"></div>
    </div>
  `;

  document.body.appendChild(root);
  window.__claudeFileManager = root;

  const $ = selector => root.querySelector(selector);
  let files = [];
  let selected = new Set();
  let running = false;
  let stopRequested = false;

  function status(message) {
    $("#cf-status").textContent = message;
  }

  function log(message) {
    const line = document.createElement("div");
    line.textContent = message;
    $("#cf-log").prepend(line);
  }

  function updateCounts() {
    $("#cf-count").textContent = `${files.length} files scanned`;
    $("#cf-selected").textContent = `${selected.size} selected`;
  }

  function render() {
    const query = normalise($("#cf-search").value).toLowerCase();
    const list = $("#cf-list");
    list.innerHTML = "";

    files.forEach(file => {
      const searchable = [
        file.filename,
        ...file.cells
      ].join(" ").toLowerCase();

      if (query && !searchable.includes(query)) return;

      const label = document.createElement("label");
      label.style.cssText = `
        display:flex;gap:8px;padding:9px 4px;
        border-bottom:1px solid #383838;cursor:pointer;
      `;

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = selected.has(file.id);
      checkbox.addEventListener("change", () => {
        checkbox.checked
          ? selected.add(file.id)
          : selected.delete(file.id);
        updateCounts();
      });

      const details = document.createElement("span");
      details.style.cssText = "min-width:0;overflow-wrap:anywhere";
      details.innerHTML = `
        <strong>${escapeHTML(file.filename)}</strong>
        <div style="color:#aaa;font-size:11px">
          ${escapeHTML(file.cells.slice(1).join(" · "))}
        </div>
      `;

      label.append(checkbox, details);
      list.append(label);
    });

    updateCounts();
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;",
      '"': "&quot;", "'": "&#39;"
    })[c]);
  }

  async function scan() {
    if (running) return;

    const dialog = getDialog();
    if (!dialog) {
      status("Uploaded files settings page not detected.");
      return;
    }

    status("Loading all uploaded files...");
    files = [];
    selected.clear();
    render();

    let previousCount = -1;
    let unchanged = 0;

    // Load additional pages until Load more disappears or stops responding.
    for (let page = 0; page < 100; page++) {
      const currentRows = getRows();
      const currentCount = currentRows.length;

      const loadButton = [...dialog.querySelectorAll("button")]
        .find(b => normalise(b.innerText) === "Load more" &&
          visible(b) && !b.disabled);

      if (!loadButton) break;

      loadButton.click();
      await sleep(900);

      const newCount = getRows().length;

      if (newCount <= currentCount || newCount === previousCount) {
        unchanged++;
      } else {
        unchanged = 0;
      }

      previousCount = newCount;

      if (unchanged >= 3) {
        status("Load more stopped responding. Scan may be incomplete.");
        break;
      }
    }

    const rows = getRows();

    files = rows.map((row, index) => {
      const details = getDetails(row);
      return {
        id: `file-${index}`,
        filename: details.filename,
        cells: details.cells,
        signature: details.signature
      };
    });

    render();
    status(`Scan complete: ${files.length} files found.`);
    log(`Scanned ${files.length} uploaded files.`);
  }

  function findMatchingRow(file) {
    return getRows().find(row => {
      const details = getDetails(row);
      return details.signature === file.signature;
    });
  }

  async function waitForPopup(timeout = 5000) {
    const start = Date.now();

    while (Date.now() - start < timeout) {
      const popup = [...document.querySelectorAll('[role="alertdialog"]')]
        .find(visible);

      if (popup) return popup;
      await sleep(150);
    }

    return null;
  }

  async function waitForRemoval(file, timeout = 7000) {
    const start = Date.now();

    while (Date.now() - start < timeout) {
      if (!findMatchingRow(file)) return true;
      await sleep(200);
    }

    return false;
  }

  async function deleteFiles() {
    if (running) return;

    if (!files.length || !selected.size) {
      status("Scan and select files first.");
      return;
    }

    const targets = files.filter(f => selected.has(f.id));

    const confirmation = prompt(
      `You are about to delete ${targets.length} uploaded file(s).\n\n` +
      `This cannot be undone through this tool.\n\n` +
      `Type DELETE to continue:`
    );

    if (confirmation !== "DELETE") {
      status("Deletion cancelled.");
      return;
    }

    running = true;
    stopRequested = false;

    let completed = 0;

    try {
      for (const file of targets) {
        if (stopRequested) break;

        status(`Deleting ${completed + 1} of ${targets.length}: ${file.filename}`);

        const row = findMatchingRow(file);

        if (!row) {
          log(`STOPPED: Could not locate ${file.filename}`);
          break;
        }

        const deleteButton = row.querySelector(
          'button[aria-label^="Delete "]'
        );

        if (!deleteButton ||
            deleteButton.getAttribute("aria-label") !==
              `Delete ${file.filename}`) {
          log(`STOPPED: Delete button mismatch for ${file.filename}`);
          break;
        }

        deleteButton.click();

        const popup = await waitForPopup();

        if (!popup) {
          log(`STOPPED: No confirmation popup for ${file.filename}`);
          break;
        }

        const popupText = normalise(popup.innerText);

        if (!popupText.includes(file.filename)) {
          log(`SAFETY STOP: Popup filename did not match ${file.filename}`);

          const cancel = [...popup.querySelectorAll("button")]
            .find(b => normalise(b.innerText) === "Cancel");

          cancel?.click();
          break;
        }

        const confirmButton = [...popup.querySelectorAll("button")]
          .find(b => normalise(b.innerText) === "Delete" && !b.disabled);

        if (!confirmButton) {
          log(`STOPPED: Confirmation button not found for ${file.filename}`);
          break;
        }

        confirmButton.click();

        const removed = await waitForRemoval(file);

        if (!removed) {
          log(`STOPPED: Could not verify removal of ${file.filename}`);
          break;
        }

        completed++;
        selected.delete(file.id);
        log(`Deleted: ${file.filename}`);
        render();
        await sleep(500);
      }
    } catch (error) {
      log(`ERROR: ${error.message}`);
    } finally {
      running = false;
      status(
        stopRequested
          ? `Stopped. ${completed} file(s) deleted.`
          : `Finished. ${completed} file(s) deleted.`
      );
    }
  }

  root.addEventListener("click", async event => {
    const button = event.target.closest("[data-action]");
    if (!button) return;

    switch (button.dataset.action) {
      case "close":
        if (running) {
          status("Stop deletion before closing.");
          return;
        }
        root.remove();
        break;

      case "scan":
        await scan();
        break;

      case "select":
        files.forEach(f => selected.add(f.id));
        render();
        break;

      case "clear":
        selected.clear();
        render();
        break;

      case "delete":
        await deleteFiles();
        break;

      case "stop":
        stopRequested = true;
        status("Stop requested. Waiting for current operation...");
        break;
    }
  });

  $("#cf-search").addEventListener("input", render);

  status("Ready. Click Scan all files.");
  log("Manager loaded. No files have been changed.");
})();
