/* The Mosquito Alert reports page (a region without estimates for places yet; John, 19 December 2026): the reports on a
   map (data/reports_ma.csv, written by the region's daily run: R/region_spatial_functions.R), the reports by year, and
   a line that estimates for places will come once there are enough reports. Two kinds of file: the reports of the
   region's species identified by the experts or the AI, at about 100 m (Attica), coloured by species; and every report
   of the participation page, at about 10 m (Jamaica; the file's JSON lists its types), coloured by type: adult
   mosquitoes, bites and breeding sites, with the adults' identifications. The year shown is kept in the address
   (#years=2026). */
(function () {
  "use strict";
  const P = window.Portal, t = P.t;
  P.frame("reports.html", "reports.title");
  // one colour per species: the tiger mosquito in the portal's orange, the yellow fever mosquito in purple
  // and the albopictus/cretinus group (Attica) in mustard
  const COLOR = { albopictus: "#f47230", aegypti: "#7b3fb5", albopictus_cretinus: "#e6ab02" };
  // one colour per type of report, in a file of every report (ColorBrewer's Dark2)
  const TYPE_COLOR = { adult: "#d95f02", bite: "#7570b3", site: "#1b9e77" };

  Promise.all([P.json("data/reports_ma.json"), P.csv("data/reports_ma.csv"), P.json("data/geo/area.geojson").catch(() => null)])
    .then(([info, rows, area]) => draw(info, rows, area))
    .catch(P.fail);

  function draw(info, rows, area) {
    const $ = (id) => document.getElementById(id);
    const species = info.species;
    const name = (s) => t("species." + s);
    const plain = (s) => t("species." + s + ".plain");
    const join = (xs) => (xs.length < 2 ? xs.join("") : xs.slice(0, -1).join(", ") + " " + t("w.and") + " " + xs[xs.length - 1]);
    // every report, by type (the JSON lists the types), or the identified reports, by species
    const types = Array.isArray(info.types) ? info.types : null;
    const key = types ? "type" : "species";
    const cats = types || species;
    const catColor = (c) => (types ? TYPE_COLOR[c] : COLOR[c]);
    const catName = (c) => (types ? t("type." + c) : name(c));
    const catOf = (c) => (types ? t("type." + c + ".of") : plain(c));
    const precision = t("precision." + (info.digits || 3));
    const nReports = (n) => t(n === 1 ? "reports.n.one" : "reports.n.many", { n: P.fmtNum(n, 0) });
    const areaName = info.area.name;
    const words = { area: areaName, species: join(species.map(name)), precision };
    // the words with the region's area and species
    document.querySelectorAll("[data-i18n-html^='reports.']").forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml, words); });
    document.querySelectorAll("[data-i18n^='reports.']").forEach((el) => { el.textContent = t(el.dataset.i18n, words); });
    document.title = t("reports.title", words) + " · " + t("site.name");

    // ---- how many, from when to when, and when they were pulled ----
    const pulled = P.fmtDay(String(info.pulled).slice(0, 10));
    if (!rows.length) {
      $("status").innerHTML = types ? t("reports.types.status.none_html", { pulled })
        : t("reports.status.none_html", { species: join(species.map(name)), pulled });
    } else if (types) {
      // every report: how many of each type
      const first = d3.min(rows, (r) => r.date), last = d3.max(rows, (r) => r.date);
      const span = +first === +last ? t("reports.span.one", { day: P.fmtDay(first) })
        : t("reports.span.range", { first: P.fmtDay(first), last: P.fmtDay(last) });
      const list = types.map((c) => t("reports.types.of", { n: P.fmtNum(rows.filter((r) => r.type === c).length, 0), type: catOf(c) }));
      $("status").innerHTML = t("reports.types.status_html", { total: nReports(rows.length), list: join(list), span, pulled });
    } else {
      // one species: how many; several: how many of each, those with reports first
      const n = (s) => rows.filter((r) => r.species === s).length;
      const first = d3.min(rows, (r) => r.date), last = d3.max(rows, (r) => r.date);
      const span = +first === +last ? t("reports.span.one", { day: P.fmtDay(first) })
        : t("reports.span.range", { first: P.fmtDay(first), last: P.fmtDay(last) });
      const total = t(rows.length === 1 ? "reports.n.one" : "reports.n.many", { n: P.fmtNum(rows.length, 0) });
      const list = species.slice().sort((a, b) => d3.descending(n(a), n(b))).map((s) =>
        t("reports.of", { species: name(s), n: n(s) ? P.fmtNum(n(s), 0) : t("reports.of.none") }));
      $("status").innerHTML = species.length === 1
        ? t("reports.status.one_html", { total, species: name(species[0]), span, pulled })
        : t("reports.status_html", { total, list: list.join("; "), span, pulled });
    }

    // ---- the years shown ----
    const years = Array.from(new Set(rows.map((r) => r.date.getUTCFullYear()))).sort(d3.descending);
    let chosen = P.getState().years || "all";
    if (chosen !== "all" && !years.includes(+chosen)) chosen = "all";
    if (years.length > 1) {
      const sel = $("years");
      sel.innerHTML = `<option value="all">${t("reports.years.all")}</option>` +
        years.map((y) => `<option value="${y}">${y}</option>`).join("");
      sel.value = String(chosen);
      sel.addEventListener("change", () => { chosen = sel.value; P.setState({ years: chosen === "all" ? null : chosen }); drawPoints(); });
      $("years-control").hidden = false;
    }

    // ---- the map: the region's outline, then a circle per place (rounded) and species or type ----
    const map = P.baseMap("map", { minZoom: 6 });
    if (area) {
      const outline = L.geoJSON(area, { interactive: false,
                                        style: { fill: false, color: P.INK2, weight: 1.2, opacity: 0.8, dashArray: "5,4" } }).addTo(map);
      map.fitBounds(outline.getBounds(), { padding: [6, 6] });
      map.attributionControl.addAttribution(t("reports.area_attribution_html"));
    } else {
      const c = info.area.centre;
      map.fitBounds(L.latLng(c.lat, c.lon).toBounds(1.6 * info.area.radius_km * 1000));
    }
    const layer = L.layerGroup().addTo(map);
    const legend = L.control({ position: "bottomright" });
    legend.onAdd = () => L.DomUtil.create("div", "map-legend");
    legend.addTo(map);
    // the legend: each species or type (with its count among the reports shown) and what a circle is
    const drawLegend = (shown) => {
      const count = (c) => (types ? ` (${P.fmtNum(shown.filter((r) => r.type === c).length, 0)})` : "");
      legend.getContainer().innerHTML = `<div class="legend-keys">` + cats.map((c) =>
        `<span><span class="dot" style="background:${catColor(c)}"></span>${catName(c)}${count(c)}</span>`).join("") + `</div>` +
        `<div class="legend-keys">${types ? t("reports.types.legend.size", words) : t("reports.legend.size")}</div>`;
    };
    const days = (g) => (+g.first === +g.last ? P.fmtDay(g.first) : t("w.range", { lo: P.fmtDay(g.first), hi: P.fmtDay(g.last) }));
    // an adult's identification: the species, else whether the experts could not say or nobody has identified it yet
    const idOf = (r) => r.species || (r.validated === true ? "unidentifiable" : "none");
    const ids = (rs) => {
      const c = d3.rollups(rs, (v) => v.length, idOf).sort((a, b) => d3.descending(a[1], b[1]));
      return c.map(([k, n]) => t("id." + k) + (rs.length > 1 ? ` (${P.fmtNum(n, 0)})` : "")).join(", ");
    };
    const tip = (g) => (types
      ? t("reports.types.tip_html", { n: nReports(g.n), type: catOf(g.cat), days: days(g), precision,
                                      ids: g.cat === "adult" ? t("reports.types.ids_html", { list: ids(g.rows) }) : "" })
      : t(g.n === 1 ? "reports.tip.one_html" : "reports.tip.many_html", { n: P.fmtNum(g.n, 0), species: name(g.cat), days: days(g) }));

    function drawPoints() {
      layer.clearLayers();
      const shown = rows.filter((r) => chosen === "all" || r.date.getUTCFullYear() === +chosen);
      const groups = d3.groups(shown, (r) => `${r.lat}|${r.lon}|${r[key]}`).map(([, rs]) => ({
        lat: rs[0].lat, lon: rs[0].lon, cat: rs[0][key], n: rs.length, rows: rs,
        first: d3.min(rs, (r) => r.date), last: d3.max(rs, (r) => r.date) }));
      // the bigger circles first, so that the smaller stay on top
      groups.sort((a, b) => d3.descending(a.n, b.n));
      for (const g of groups)
        L.circleMarker([g.lat, g.lon], { radius: 4 + 2 * Math.sqrt(g.n), color: "#ffffff", weight: 1.2,
                                         fillColor: catColor(g.cat), fillOpacity: 0.85 })
          .bindTooltip(tip(g), { sticky: false }).addTo(layer);
      drawLegend(shown);
      drawChart();
    }

    // ---- the reports by year, by species or type ----
    function drawChart() {
      const el = $("chart");
      const width = Math.max(300, Math.floor(el.clientWidth || 640));
      const now = new Date().getUTCFullYear();
      const y0 = rows.length ? d3.min(years) : now;
      const span = d3.range(Math.min(y0, now), now + 1);
      const counts = [];
      for (const y of span) for (const c of cats)
        counts.push({ year: String(y), cat: c, n: rows.filter((r) => r[key] === c && r.date.getUTCFullYear() === y).length });
      $("chart-title").textContent = t("reports.chart.title");
      $("chart-sub").textContent = t(types ? "reports.types.chart.sub" : "reports.chart.sub", words);
      $("chart-legend").innerHTML = cats.length > 1 ? cats.map((c) =>
        `<span class="key"><span class="line" style="border-color:${catColor(c)};border-top-width:8px"></span>${catName(c)}</span>`).join("") : "";
      const max = d3.max(d3.rollups(counts, (v) => d3.sum(v, (d) => d.n), (d) => d.year), (d) => d[1]) || 0;
      const chart = Plot.plot({
        width, height: 200, marginLeft: 40, marginRight: 10, marginTop: 14, marginBottom: 28,
        style: { fontFamily: "inherit", fontSize: "12px", color: P.INK2 },
        x: { label: null, domain: span.map(String), padding: 0.25 },
        y: { label: null, grid: true, domain: [0, Math.max(4, max)], nice: true, tickFormat: (x) => (Number.isInteger(x) ? P.fmtNum(x, 0) : "") },
        color: { domain: cats, range: cats.map(catColor) },
        marks: [
          Plot.ruleY([0], { stroke: "#cccccc" }),
          Plot.barY(counts, { x: "year", y: "n", fill: "cat",
                              fillOpacity: (d) => (chosen === "all" || d.year === String(chosen) ? 0.9 : 0.3),
                              title: (d) => (types ? t("reports.types.bar", { year: d.year, n: nReports(d.n), type: catOf(d.cat) })
                                : t(d.n === 1 ? "reports.bar.one" : "reports.bar.many", { n: P.fmtNum(d.n, 0), species: plain(d.cat), year: d.year })),
                              tip: { fontSize: 12 } }),
        ],
      });
      el.replaceChildren(chart);
    }

    $("note").innerHTML = t("reports.note_html", { ...words, href: P.dataUrl("data/reports_ma.csv") });
    drawPoints();
    P.onResize(() => { drawChart(); map.invalidateSize(); });
  }
})();
