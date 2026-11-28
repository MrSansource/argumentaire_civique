const data = window.US_OCCUPATION_DATA;
const graeberData = window.GRAEBER_BJ_DATA;

const metricDefs = {
  medianEarnings: { label: "Revenu median", format: money, colors: ["#f6e7b8", "#d69d2e", "#b8422e"] },
  femaleShare: { label: "% femmes", format: percent, colors: ["#e6eadc", "#70a37f", "#2f6f5e"] },
  bachelorsPlusShare: { label: "% bachelor+", format: percent, colors: ["#e9e4d3", "#66a2a8", "#0b8793"] },
  cognitive: { label: "Cognitif", format: score, colors: ["#eee5cf", "#6d8fb4", "#355c9a"] },
  manualPhysical: { label: "Manuel/physique", format: score, colors: ["#f3e3cb", "#d69d2e", "#7e4d24"] },
};

const state = {
  current: data.tree,
  stack: [data.tree],
  selected: data.tree.metrics,
  colorMetric: "medianEarnings",
};

const bjState = {
  values: {},
  search: "",
  family: "all",
  seedFilter: "all",
};

const bjColors = {
  flunky: "#8aa29e",
  goon: "#b8422e",
  duct_taper: "#d69d2e",
  box_ticker: "#355c9a",
  taskmaster: "#2f6f5e",
  proxy_support: "#e56b6f",
  bj_infrastructure: "#6d597a",
  task_contamination: "#c24c8a",
};

const bjStorageKey = "us-occupation-atlas-bj-percentages-v1";

const tooltip = d3.select("#tooltip");

function money(value) {
  return value == null ? "-" : `$${d3.format(",")(value)}`;
}

function percent(value) {
  return value == null ? "-" : `${d3.format(".1f")(value)}%`;
}

function score(value) {
  return value == null ? "-" : d3.format(".2f")(value);
}

function workers(value) {
  if (value == null) return "-";
  if (value >= 1_000_000) return `${d3.format(".2s")(value).replace("G", "B")}`;
  return d3.format(",")(value);
}

function getMetric(row, key) {
  return row?.[key] ?? null;
}

function currentLeaves(node) {
  const root = d3.hierarchy(node);
  return root.leaves().map((d) => d.data.metrics).filter(Boolean);
}

function colorScaleFor(metric, rows) {
  const def = metricDefs[metric];
  const values = rows.map((r) => getMetric(r, metric)).filter((v) => v != null && Number.isFinite(v));
  values.sort(d3.ascending);
  const domain = values.length
    ? [d3.quantile(values, 0.05), d3.quantile(values, 0.5), d3.quantile(values, 0.95)]
    : [0, 0.5, 1];
  return d3.scaleLinear().domain(domain).range(def.colors).clamp(true);
}

function updateStats() {
  const row = state.current.metrics || {};
  d3.select("#statWorkers").text(workers(row.workers));
  d3.select("#statPay").text(money(row.medianEarnings));
  d3.select("#statMatched").text(`${data.meta.onetMatched}/${data.meta.detailedRecords}`);
  d3.select("#sourceNote").html(
    `${data.meta.universe}<br><br>${data.meta.builtFrom.join("<br>")}`
  );
}

function renderBreadcrumb() {
  d3.select("#breadcrumb").text(state.stack.map((d) => d.title).join(" / "));
  d3.select("#zoomOut").property("disabled", state.stack.length <= 1);
}

function renderTreemap() {
  const svg = d3.select("#treemap");
  const box = svg.node().getBoundingClientRect();
  const width = Math.max(320, box.width);
  const height = Math.max(420, box.height);
  svg.attr("viewBox", `0 0 ${width} ${height}`);

  const visibleChildren = (state.current.children || []).map((node) => ({
    id: node.id,
    title: node.title,
    value: node.metrics?.workers || node.value || 0,
    metrics: node.metrics,
    hasChildren: Boolean(node.children && node.children.length),
    original: node,
  }));

  const root = d3
    .hierarchy({ children: visibleChildren })
    .sum((d) => d.value || 0)
    .sort((a, b) => b.value - a.value);

  d3.treemap().tile(d3.treemapSquarify.ratio(1.35)).size([width, height]).paddingInner(4).paddingOuter(1)(root);

  const leaves = root.leaves();
  const color = colorScaleFor(state.colorMetric, leaves.map((d) => d.data.metrics));
  const selectedId = state.selected?.id;

  const tiles = svg.selectAll("g.tile").data(leaves, (d) => d.data.id);

  tiles.exit().remove();

  const enter = tiles
    .enter()
    .append("g")
    .attr("class", "tile")
    .on("mousemove", (event, d) => showTip(event, d.data.metrics))
    .on("mouseleave", hideTip)
    .on("click", (_, d) => {
      if (d.data.hasChildren) {
        state.current = d.data.original;
        state.stack.push(d.data.original);
        state.selected = d.data.original.metrics;
        renderAll();
      } else {
        state.selected = d.data.metrics;
        renderTreemap();
        renderDetail();
      }
    });

  enter.append("rect");
  enter.append("text").attr("class", "title");
  enter.append("text").attr("class", "subtext");

  const merged = enter.merge(tiles);
  merged
    .transition()
    .duration(360)
    .attr("transform", (d) => `translate(${d.x0},${d.y0})`);

  merged
    .select("rect")
    .transition()
    .duration(360)
    .attr("width", (d) => Math.max(0, d.x1 - d.x0))
    .attr("height", (d) => Math.max(0, d.y1 - d.y0))
    .attr("fill", (d) => color(getMetric(d.data.metrics, state.colorMetric)))
    .attr("stroke-width", (d) => (d.data.metrics?.id === selectedId ? 4 : 1.4));

  merged.each(function (d) {
    const g = d3.select(this);
    const w = d.x1 - d.x0;
    const h = d.y1 - d.y0;
    const title = d.data.title;
    const row = d.data.metrics;
    const fontSize = Math.max(10, Math.min(17, Math.sqrt(w * h) / 18));
    g.select(".title")
      .attr("x", 8)
      .attr("y", 18)
      .attr("font-size", fontSize)
      .text(w > 90 && h > 40 ? title.slice(0, Math.floor(w / (fontSize * 0.55))) : "");
    g.select(".subtext")
      .attr("x", 8)
      .attr("y", 18 + fontSize + 5)
      .attr("font-size", Math.max(9, fontSize - 3))
      .text(w > 110 && h > 64 ? `${workers(row.workers)} · ${money(row.medianEarnings)}` : "");
  });
}

function renderDetail() {
  const row = state.selected || data.tree.metrics;
  d3.select("#detailTitle").text(row.displayTitle || row.title || "Total");
  const metrics = [
    ["Travailleurs", workers(row.workers)],
    ["Revenu median", money(row.medianEarnings)],
    ["Femmes", percent(row.femaleShare)],
    ["Pay ratio F/H", row.genderPayRatio == null ? "-" : d3.format(".3f")(row.genderPayRatio)],
    ["Bachelor+", percent(row.bachelorsPlusShare)],
    ["55-64 ans", percent(row.age55_64Share)],
    ["Cognitif", score(row.cognitive)],
    ["Manuel", score(row.manualPhysical)],
  ];
  d3.select("#metricGrid")
    .selectAll(".metric")
    .data(metrics)
    .join("div")
    .attr("class", "metric")
    .html((d) => `<strong>${d[1]}</strong><span>${d[0]}</span>`);

  const onet = row.onet;
  d3.select("#detailDescription").text(
    onet
      ? `${onet.description} (${onet.matchMethod}, score ${onet.matchScore})`
      : row.isCategory
        ? "Categorie agregatee Census."
        : "Pas de fiche O*NET appariee automatiquement."
  );

  d3.select("#taskList")
    .selectAll(".task")
    .data(onet?.tasks || [])
    .join("div")
    .attr("class", "task")
    .text((d) => d.task);
}

function showTip(event, row) {
  tooltip
    .style("opacity", 1)
    .style("left", `${event.clientX}px`)
    .style("top", `${event.clientY}px`)
    .html(
      `<strong>${row.displayTitle || row.title}</strong><br>` +
        `${workers(row.workers)} travailleurs<br>` +
        `${money(row.medianEarnings)} revenu median<br>` +
        `${percent(row.femaleShare)} femmes`
    );
}

function hideTip() {
  tooltip.style("opacity", 0);
}

function renderCorrelation() {
  const svg = d3.select("#corrHeatmap");
  const box = svg.node().getBoundingClientRect();
  const width = Math.max(520, box.width);
  const height = Math.max(520, box.height);
  const margin = { top: 130, right: 24, bottom: 24, left: 150 };
  svg.attr("viewBox", `0 0 ${width} ${height}`);
  svg.selectAll("*").remove();

  const labels = data.correlations.labels;
  const n = labels.length;
  const size = Math.min((width - margin.left - margin.right) / n, (height - margin.top - margin.bottom) / n);
  const color = d3.scaleLinear().domain([-1, 0, 1]).range(["#b8422e", "#f7edd8", "#2f6f5e"]);
  const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);

  const cells = [];
  data.correlations.matrix.forEach((row, i) => {
    row.forEach((value, j) => cells.push({ i, j, value }));
  });

  g.selectAll("rect")
    .data(cells)
    .join("rect")
    .attr("x", (d) => d.j * size)
    .attr("y", (d) => d.i * size)
    .attr("width", size - 1)
    .attr("height", size - 1)
    .attr("fill", (d) => (d.value == null ? "#ddd3c0" : color(d.value)))
    .on("mousemove", (event, d) => {
      tooltip
        .style("opacity", 1)
        .style("left", `${event.clientX}px`)
        .style("top", `${event.clientY}px`)
        .html(`<strong>${labels[d.i]} × ${labels[d.j]}</strong><br>${d.value ?? "-"}`);
    })
    .on("mouseleave", hideTip);

  g.selectAll("text.value")
    .data(cells.filter((d) => d.i !== d.j))
    .join("text")
    .attr("x", (d) => d.j * size + size / 2)
    .attr("y", (d) => d.i * size + size / 2 + 4)
    .attr("text-anchor", "middle")
    .attr("font-size", Math.max(8, size * 0.24))
    .attr("fill", "#161512")
    .text((d) => (size > 34 && d.value != null ? d3.format(".2f")(d.value) : ""));

  svg
    .append("g")
    .attr("transform", `translate(${margin.left},${margin.top - 8})`)
    .selectAll("text")
    .data(labels)
    .join("text")
    .attr("class", "corr-label")
    .attr("transform", (_, i) => `translate(${i * size + size / 2},0) rotate(-58)`)
    .attr("text-anchor", "start")
    .text((d) => d);

  svg
    .append("g")
    .attr("transform", `translate(${margin.left - 8},${margin.top})`)
    .selectAll("text")
    .data(labels)
    .join("text")
    .attr("class", "corr-label")
    .attr("x", 0)
    .attr("y", (_, i) => i * size + size / 2 + 4)
    .attr("text-anchor", "end")
    .text((d) => d);
}

function renderMca() {
  const svg = d3.select("#mcaPlot");
  const box = svg.node().getBoundingClientRect();
  const width = Math.max(560, box.width);
  const height = Math.max(560, box.height);
  const margin = { top: 22, right: 24, bottom: 42, left: 54 };
  const metric = d3.select("#mcaColor").property("value");
  svg.attr("viewBox", `0 0 ${width} ${height}`);
  svg.selectAll("*").remove();

  const points = data.mca.points;
  const x = d3.scaleLinear().domain(d3.extent(points, (d) => d.x)).nice().range([margin.left, width - margin.right]);
  const y = d3.scaleLinear().domain(d3.extent(points, (d) => d.y)).nice().range([height - margin.bottom, margin.top]);
  const r = d3.scaleSqrt().domain(d3.extent(points, (d) => d.workers)).range([2.5, 13]);
  const color = colorScaleFor(metric, points);

  svg
    .append("g")
    .attr("class", "axis")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(d3.axisBottom(x).ticks(6));
  svg.append("g").attr("class", "axis").attr("transform", `translate(${margin.left},0)`).call(d3.axisLeft(y).ticks(6));

  svg
    .append("g")
    .selectAll("line")
    .data([0])
    .join("line")
    .attr("x1", x(0))
    .attr("x2", x(0))
    .attr("y1", margin.top)
    .attr("y2", height - margin.bottom)
    .attr("stroke", "#cfc5b2");
  svg
    .append("line")
    .attr("x1", margin.left)
    .attr("x2", width - margin.right)
    .attr("y1", y(0))
    .attr("y2", y(0))
    .attr("stroke", "#cfc5b2");

  svg
    .append("g")
    .selectAll("circle")
    .data(points)
    .join("circle")
    .attr("cx", (d) => x(d.x))
    .attr("cy", (d) => y(d.y))
    .attr("r", (d) => r(d.workers))
    .attr("fill", (d) => color(d[metric]))
    .attr("stroke", "#161512")
    .attr("stroke-width", 0.7)
    .attr("opacity", 0.76)
    .on("mousemove", (event, d) => {
      tooltip
        .style("opacity", 1)
        .style("left", `${event.clientX}px`)
        .style("top", `${event.clientY}px`)
        .html(
          `<strong>${d.title}</strong><br>${workers(d.workers)} travailleurs<br>` +
            `${money(d.medianEarnings)} revenu median<br>${percent(d.femaleShare)} femmes`
        );
    })
    .on("mouseleave", hideTip);

  svg
    .append("g")
    .selectAll("text")
    .data(data.mca.categories)
    .join("text")
    .attr("x", (d) => x(d.x))
    .attr("y", (d) => y(d.y))
    .attr("font-size", 11)
    .attr("font-weight", 700)
    .attr("fill", "#4d473b")
    .text((d) => d.category.replace(":", " "));

  d3.select("#mcaInertia").text(
    `axes ${d3.format(".1%")(data.mca.inertia[0])} / ${d3.format(".1%")(data.mca.inertia[1])}`
  );
}

function seedBjValues() {
  const seeded = {};
  for (const row of graeberData.rows) {
    seeded[row.id] = { ...row.values };
  }
  try {
    const saved = JSON.parse(localStorage.getItem(bjStorageKey) || "{}");
    bjState.values = { ...seeded, ...saved };
  } catch {
    bjState.values = seeded;
  }
}

function saveBjValues() {
  localStorage.setItem(bjStorageKey, JSON.stringify(bjState.values));
}

function bjSeedById() {
  return new Map(graeberData.rows.map((row) => [row.id, row]));
}

function flattenBjTree() {
  const rows = [];
  const rootChildren = data.tree.children || [];
  function visit(node, level, family, path) {
    const row = node.metrics || {};
    const isMeta = Boolean(row.isCategory || (node.children && node.children.length));
    const nextFamily = level === 1 ? node.title : family;
    rows.push({
      id: row.id || node.id,
      title: node.title,
      level,
      family: nextFamily || "Total",
      path: [...path, node.title],
      isMeta,
      workers: row.workers || 0,
      node,
      metrics: row,
    });
    for (const child of node.children || []) {
      visit(child, level + 1, nextFamily, [...path, node.title]);
    }
  }
  for (const child of rootChildren) visit(child, 1, child.title, []);
  return rows;
}

const bjFlatRows = flattenBjTree();
const bjSeedMap = bjSeedById();

function bjLeavesUnder(row) {
  const leaves = [];
  function visit(node) {
    const metrics = node.metrics || {};
    if (metrics.isCategory || (node.children && node.children.length)) {
      for (const child of node.children || []) visit(child);
    } else {
      leaves.push(metrics);
    }
  }
  visit(row.node);
  return leaves;
}

function bjRowVisible(row) {
  if (bjState.family !== "all" && row.family !== bjState.family) return false;
  const q = bjState.search.trim().toLowerCase();
  const descendants = row.isMeta ? bjLeavesUnder(row) : [row.metrics];
  const textHit =
    !q ||
    row.title.toLowerCase().includes(q) ||
    descendants.some((leaf) => (leaf.title || "").toLowerCase().includes(q));
  if (!textHit) return false;
  if (bjState.seedFilter === "all") return true;
  const hasSeed = descendants.some((leaf) => {
    const seed = bjSeedMap.get(leaf.id);
    return seed && graeberData.columns.some((col) => (seed.values[col.key] || 0) > 0);
  });
  return bjState.seedFilter === "seeded" ? hasSeed : !hasSeed;
}

function bjLeafValues(id) {
  if (!bjState.values[id]) {
    bjState.values[id] = Object.fromEntries(graeberData.columns.map((col) => [col.key, 0]));
  }
  return bjState.values[id];
}

function bjAggregate(row, key) {
  const leaves = bjLeavesUnder(row);
  const totalWorkers = d3.sum(leaves, (leaf) => leaf.workers || 0);
  if (!totalWorkers) return 0;
  const weighted = d3.sum(leaves, (leaf) => (leaf.workers || 0) * ((bjLeafValues(leaf.id)[key] || 0) / 100));
  return (weighted / totalWorkers) * 100;
}

function bjCellBackground(key, value) {
  const t = Math.max(0, Math.min(1, (Number(value) || 0) / 100));
  return d3.interpolateRgb("#fffaf0", bjColors[key])(0.12 + t * 0.82);
}

function bjCellTextColor(value) {
  return Number(value) >= 72 ? "#fffaf0" : "#161512";
}

function renderBjFamilyFilter() {
  const select = d3.select("#bjFamilyFilter");
  const families = Array.from(new Set(bjFlatRows.filter((row) => row.level === 1).map((row) => row.family)));
  select
    .selectAll("option.family")
    .data(families)
    .join("option")
    .attr("class", "family")
    .attr("value", (d) => d)
    .text((d) => d);
}

function renderBjTableHead() {
  const head = d3.select("#bjTableHead");
  const groupRow = head.selectAll("tr.group-row").data([graeberData.columns]).join("tr").attr("class", "group-row");
  groupRow.selectAll("th").remove();
  groupRow.append("th").attr("class", "occupation-col").attr("rowspan", 2).text("Metier / categorie");
  groupRow.append("th").attr("class", "workers-col").attr("rowspan", 2).text("Effectifs");
  const groups = d3.rollups(
    graeberData.columns,
    (cols) => cols.length,
    (col) => col.group
  );
  for (const [group, count] of groups) {
    groupRow.append("th").attr("colspan", count).text(group);
  }

  const labelRow = head.selectAll("tr.label-row").data([graeberData.columns]).join("tr").attr("class", "label-row");
  labelRow
    .selectAll("th")
    .data(graeberData.columns)
    .join("th")
    .text((d) => d.label);
}

function renderBjTable() {
  renderBjTableHead();
  const rows = bjFlatRows.filter(bjRowVisible);
  const tbody = d3.select("#bjTableBody");
  const trs = tbody.selectAll("tr").data(rows, (d) => d.id).join("tr");
  trs
    .attr("class", (d) => (d.isMeta ? `meta-row level-${Math.min(d.level, 3)}` : "occupation-row"))
    .each(function (row) {
      const tr = d3.select(this);
      tr.selectAll("td").remove();
      const seed = bjSeedMap.get(row.id);
      const indent = row.isMeta ? Math.max(0, row.level - 1) * 16 : Math.max(0, row.level - 1) * 18;
      tr.append("td")
        .attr("class", "occupation-col")
        .style("padding-left", `${8 + indent}px`)
        .html(
          `${row.title}${!row.isMeta && seed && seed.primary !== "ambiguous" && seed.primary !== "direct_value" ? `<span class="seed-badge">${seed.primary}</span>` : ""}`
        );
      tr.append("td").attr("class", "workers-col").text(workers(row.workers));

      for (const col of graeberData.columns) {
        const td = tr.append("td");
        if (row.isMeta) {
          const value = bjAggregate(row, col.key);
          td.attr("class", "agg-cell")
            .style("background", bjCellBackground(col.key, value))
            .style("color", bjCellTextColor(value))
            .text(`${d3.format(".1f")(value)}%`);
        } else {
          const value = bjLeafValues(row.id)[col.key] || 0;
          td.attr("class", "bj-input-cell")
            .style("background", bjCellBackground(col.key, value))
            .style("color", bjCellTextColor(value));
          td.append("input")
            .attr("type", "number")
            .attr("min", 0)
            .attr("max", 100)
            .attr("step", 5)
            .attr("aria-label", `${col.label} ${row.title}`)
            .property("value", value)
            .style("background", bjCellBackground(col.key, value))
            .style("color", bjCellTextColor(value))
            .on("change", function () {
              const value = Math.max(0, Math.min(100, Number(this.value) || 0));
              this.value = value;
              bjLeafValues(row.id)[col.key] = value;
              saveBjValues();
              renderBjResults();
              renderBjTable();
            });
        }
      }
    });
}

function bjTotals() {
  const totals = graeberData.columns.map((col) => ({
    ...col,
    workers: 0,
  }));
  const byKey = new Map(totals.map((item) => [item.key, item]));
  for (const row of data.rows.filter((item) => !item.isCategory)) {
    const values = bjLeafValues(row.id);
    for (const col of graeberData.columns) {
      byKey.get(col.key).workers += (row.workers || 0) * ((values[col.key] || 0) / 100);
    }
  }
  const workforce = d3.sum(data.rows.filter((item) => !item.isCategory), (row) => row.workers || 0);
  for (const item of totals) item.share = workforce ? (item.workers / workforce) * 100 : 0;
  return { totals, workforce };
}

function renderBjResults() {
  const { totals, workforce } = bjTotals();
  d3.select("#bjTotalLabel").text(`${workers(workforce)} travailleurs de reference`);
  d3.select("#bjSummary")
    .selectAll(".bj-summary-row")
    .data(totals)
    .join("div")
    .attr("class", "bj-summary-row")
    .html(
      (d) =>
        `<span class="bj-swatch" style="background:${bjColors[d.key]}"></span>` +
        `<strong>${d.label}</strong>` +
        `<span>${d3.format(".1f")(d.share)}%</span>`
    );

  const svg = d3.select("#bjTreemap");
  const box = svg.node().getBoundingClientRect();
  const width = Math.max(320, box.width);
  const height = Math.max(320, box.height);
  svg.attr("viewBox", `0 0 ${width} ${height}`);
  svg.selectAll("*").remove();

  const root = d3
    .hierarchy({ children: totals.filter((d) => d.workers > 0) })
    .sum((d) => d.workers || 0)
    .sort((a, b) => b.value - a.value);
  d3.treemap().tile(d3.treemapSquarify.ratio(1.15)).size([width, height]).paddingInner(7).paddingOuter(5)(root);

  const tiles = svg
    .selectAll("g")
    .data(root.leaves())
    .join("g")
    .attr("class", "bj-result-tile")
    .attr("transform", (d) => `translate(${d.x0},${d.y0})`);

  tiles
    .append("rect")
    .attr("width", (d) => Math.max(0, d.x1 - d.x0))
    .attr("height", (d) => Math.max(0, d.y1 - d.y0))
    .attr("fill", (d) => bjColors[d.data.key]);

  tiles.each(function (d) {
    const g = d3.select(this);
    const w = d.x1 - d.x0;
    const h = d.y1 - d.y0;
    if (w < 80 || h < 44) return;
    g.append("text").attr("x", 9).attr("y", 20).attr("font-size", 13).text(d.data.label);
    g.append("text")
      .attr("x", 9)
      .attr("y", 40)
      .attr("font-size", 12)
      .text(`${d3.format(".1f")(d.data.share)}%`);
  });
}

function renderBjView() {
  renderBjFamilyFilter();
  renderBjTable();
  renderBjResults();
}

function renderAll() {
  updateStats();
  renderBreadcrumb();
  renderTreemap();
  renderDetail();
}

function switchTab(tab) {
  d3.selectAll(".tab").classed("active", function () {
    return this.dataset.tab === tab;
  });
  d3.selectAll(".view").classed("active", false);
  d3.select(`#${tab}-view`).classed("active", true);
  if (tab === "analysis") {
    renderCorrelation();
    renderMca();
  } else if (tab === "bj") {
    renderBjView();
  } else {
    renderTreemap();
  }
}

d3.selectAll(".tab").on("click", function () {
  switchTab(this.dataset.tab);
});

d3.select("#colorMetric").on("change", function () {
  state.colorMetric = this.value;
  renderTreemap();
});

d3.select("#mcaColor").on("change", renderMca);

d3.select("#bjSearch").on("input", function () {
  bjState.search = this.value;
  renderBjTable();
});

d3.select("#bjFamilyFilter").on("change", function () {
  bjState.family = this.value;
  renderBjTable();
});

d3.select("#bjSeedFilter").on("change", function () {
  bjState.seedFilter = this.value;
  renderBjTable();
});

d3.select("#bjReset").on("click", () => {
  localStorage.removeItem(bjStorageKey);
  seedBjValues();
  renderBjView();
});

d3.select("#zoomOut").on("click", () => {
  if (state.stack.length <= 1) return;
  state.stack.pop();
  state.current = state.stack[state.stack.length - 1];
  state.selected = state.current.metrics;
  renderAll();
});

d3.select("#searchBox").on("input", function () {
  const q = this.value.trim().toLowerCase();
  if (!q) return;
  const found = data.rows.find((row) => !row.isCategory && row.title.toLowerCase().includes(q));
  if (found) {
    state.selected = found;
    renderDetail();
  }
});

window.addEventListener("resize", () => {
  renderTreemap();
  if (d3.select("#analysis-view").classed("active")) {
    renderCorrelation();
    renderMca();
  }
  if (d3.select("#bj-view").classed("active")) {
    renderBjResults();
  }
});

seedBjValues();
renderAll();
