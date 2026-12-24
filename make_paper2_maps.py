"""Bring the three paper 2 maps in public/ in line with version 4 of the paper.

Reads the paper's county panel, the Census B15003 county table and the state
slopes, and replaces the data inside the existing HTML files. The map shapes and
the plotly code in those files are kept.

  python3 make_paper2_maps.py --merged merged_corrected.csv \
      --b15003 acs_county_2022_B15003.csv --slopes state_slopes_v4.csv

Needs pandas, numpy, matplotlib and shapely.
"""
import argparse
import base64
import io
import json
import re

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.colors import Normalize
import numpy as np
import pandas as pd
import shapely
from shapely.geometry import shape
from shapely.ops import unary_union

US_SLOPE = 0.73   # Specification C, version 4
TOP = 1.5         # end of the color scale
ABBR = dict(zip(
    "Alabama|Arizona|Arkansas|California|Colorado|Florida|Georgia|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|Michigan|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|New York|North Carolina|North Dakota|Ohio|Oklahoma|Oregon|Pennsylvania|South Carolina|South Dakota|Tennessee|Texas|Utah|Vermont|Virginia|Washington|West Virginia|Wisconsin|Wyoming".split("|"),
    "AL AZ AR CA CO FL GA ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA SC SD TN TX UT VT VA WA WV WI WY".split()))
FIPS = dict(zip(
    "01 04 05 06 08 09 10 11 12 13 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31 32 33 34 35 36 37 38 39 40 41 42 44 45 46 47 48 49 50 51 53 54 55 56".split(),
    "AL AZ AR CA CO CT DE DC FL GA ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split()))


def read_plot(path):
    """Return the page text and the plotly data and layout with their positions."""
    page = open(path, encoding="utf-8").read()
    start = re.search(r'Plotly\.newPlot\(\s*"[0-9a-f-]{36}",\s*(?=\[)', page).end()
    dec = json.JSONDecoder()
    data, end = dec.raw_decode(page, start)
    lay_at = re.compile(r"\s*,\s*").match(page, end).end()
    layout, lay_end = dec.raw_decode(page, lay_at)
    return page, data, layout, start, end, lay_at, lay_end


def write_plot(path, parts, data, layout, extra=()):
    page, _, _, start, end, lay_at, lay_end = parts
    js = lambda o: json.dumps(o, separators=(",", ":"), allow_nan=False).replace("</", "<\\/")
    out = page[:start] + js(data) + page[end:lay_at] + js(layout) + page[lay_end:]
    for old, new in extra:
        assert out.count(old) == 1, old[:60]
        out = out.replace(old, new)
    open(path, "w", encoding="utf-8", newline="\n").write(out)


def county_maps(m, public):
    # The map shapes still use the old code of Oglala Lakota County, S.D.
    loc = m.fips5.replace({"46102": "46113"}).tolist()

    parts = read_plot(f"{public}/map_2024.html")
    data, layout = parts[1], parts[2]
    t = data[0]
    assert set(loc) <= {f["id"] for f in t["geojson"]["features"]}
    t["locations"] = loc
    t["z"] = m.dem_2024.round(6).tolist()
    income = [f"${int(v):,}" if v > 0 else "not available" for v in m.median_income.fillna(-1)]
    t["customdata"] = [[n, f"{int(v):,}", i, round(d, 4)] for n, v, i, d in zip(m.NAME, m.tot_2024, income, m.degree)]
    t["hovertemplate"] = ("<b>%{customdata[0]}</b><br>Democratic share 2024: %{z:.1%}<br>Votes cast: %{customdata[1]}"
                          "<br>Median household income: %{customdata[2]}"
                          "<br>Adults 25+ with a bachelor's degree or higher: %{customdata[3]:.1%}<extra></extra>")
    write_plot(f"{public}/map_2024.html", parts, data, layout)

    parts = read_plot(f"{public}/swing_map.html")
    data, layout = parts[1], parts[2]
    t = data[0]
    t["locations"] = loc
    t["z"] = m.swing.round(6).tolist()
    t["customdata"] = [[n, round(a, 6), round(b, 6), f"{100 * s:+.1f}".replace("-", "\u2212")] for n, a, b, s in zip(m.NAME, m.dem_2020, m.dem_2024, m.swing)]
    t["hovertemplate"] = ("<b>%{customdata[0]}</b><br>Democratic share 2020: %{customdata[1]:.1%}"
                          "<br>Democratic share 2024: %{customdata[2]:.1%}<br>Swing: %{customdata[3]} points<extra></extra>")
    write_plot(f"{public}/swing_map.html", parts, data, layout)


def albers(xy):
    """Albers equal-area projection for the lower 48 states."""
    p1, p2, p0, l0 = np.radians([29.5, 45.5, 37.5, -96])
    n = (np.sin(p1) + np.sin(p2)) / 2
    c = np.cos(p1) ** 2 + 2 * n * np.sin(p1)
    lam, phi = np.radians(xy[:, 0]), np.radians(xy[:, 1])
    rho, rho0 = np.sqrt(c - 2 * n * np.sin(phi)) / n, np.sqrt(c - 2 * n * np.sin(p0)) / n
    return np.column_stack([rho * np.sin(n * (lam - l0)), rho0 - rho * np.cos(n * (lam - l0))])


def state_picture(s, features):
    """Draw the state map and return it as PNG bytes."""
    by_state = {}
    for f in features:
        if f["id"][:2] in FIPS:
            by_state.setdefault(FIPS[f["id"][:2]], []).append(shape(f["geometry"]).buffer(0.002))
    est = {r.ab: r for r in s.itertuples()}
    cmap, norm = plt.get_cmap("YlOrRd"), Normalize(0, TOP)
    fig, ax = plt.subplots(figsize=(13.6, 8.6), dpi=140)
    nudge = {"MI": (0, -.008), "FL": (.012, -.004), "LA": (-.012, .006), "ID": (0, -.025), "NJ": (.004, 0), "MD": (.002, .006), "WV": (-.006, -.004), "CA": (-.012, 0), "KY": (.008, -.002), "VA": (.012, .003), "NY": (.004, .002)}
    for ab, geoms in by_state.items():
        g = shapely.transform(unary_union(geoms), albers).simplify(0.0004)
        r = est.get(ab)
        gray = r is not None and r.p >= .05
        face = "#f1f1f1" if r is None else "#d4d4d4" if gray else cmap(norm(min(r.b, TOP)))
        for poly in getattr(g, "geoms", [g]):
            ax.fill(*poly.exterior.xy, facecolor=face, edgecolor="white", linewidth=.9)
        if r is None:
            continue
        big = max(getattr(g, "geoms", [g]), key=lambda q: q.area)
        c = big.representative_point() if ab in ("MD",) else big.centroid
        dx, dy = nudge.get(ab, (0, 0))
        ink = "#444444" if gray else "white" if r.b >= .85 else "black"
        ax.text(c.x + dx, c.y + dy, f"{ab}\n{r.b:.2f}", ha="center", va="center", fontsize=9.5 if ab not in ("NJ", "MD") else 8, fontweight="bold", color=ink, linespacing=1.05)
    ax.set_aspect("equal")
    ax.margins(.01)
    ax.axis("off")
    fig.subplots_adjust(left=.01, right=.9, top=.87, bottom=.08)
    fig.text(.02, .945, "Where is the diploma divide strongest?", fontsize=21)
    fig.text(.02, .885, "Points of 2024 Democratic share per point of adults 25+ with a bachelor's degree or higher. County regression within each state\n"
             "(controls: income, race, age, density, population). Gray: not significant (p \u2265 .05).", fontsize=11, color="#444444")
    fig.text(.02, .025, "Near-white: fewer than 15 counties (DC, DE, MA, NH, RI, VT) or not in the matched sample (CT). Alaska and Hawaii are not estimated.\n"
             "Source: Chun and Tak, version 4 (December 24, 2026), from MEDSL county returns and ACS 2022 five-year data.", fontsize=9.5, color="#555555")
    cax = fig.add_axes([.915, .14, .014, .66])
    cb = fig.colorbar(plt.cm.ScalarMappable(norm=norm, cmap=cmap), cax=cax)
    cb.set_ticks([0, .25, .5, US_SLOPE, 1, 1.25, TOP])
    cb.set_ticklabels(["0", "0.25", "0.50", f"U.S. {US_SLOPE:.2f}", "1.00", "1.25", "1.50"])
    buf = io.BytesIO()
    fig.savefig(buf, format="png")
    plt.close(fig)
    return buf.getvalue()


def state_page(s, features, public, png_out):
    path = f"{public}/state_divide_map.html"
    parts = read_plot(path)
    page, data, layout = parts[:3]
    s = s.sort_values("b")
    t = data[0]
    old_colors = set(t["marker"]["color"])
    assert old_colors == {"#bbbbbb", "#d62728"}, old_colors
    t["y"], t["x"] = s.ab.tolist(), s.b.round(4).tolist()
    t["error_x"]["array"] = ((s.hi - s.lo) / 2).round(4).tolist()
    t["customdata"] = [[round(a, 4), round(b, 4), int(n)] for a, b, n in zip(s.lo, s.hi, s.n)]
    t["marker"]["color"] = ["#bbbbbb" if p >= .05 else "#d62728" for p in s.p]
    line, note = layout["shapes"][0], layout["annotations"][0]
    line["x0"] = line["x1"] = note["x"] = US_SLOPE
    note["text"] = f"national slope {US_SLOPE:.2f}"
    layout["xaxis"]["title"]["text"] = "points of Democratic share per point of adults 25+ with a bachelor's degree or higher"
    png = state_picture(s, features)
    if png_out:
        open(png_out, "wb").write(png)
    old = re.compile(r'<div class="mapwrap"><img src="([^"]+)" alt="Diploma divide by state">').search(page)
    write_plot(path, parts, data, layout, [(old[1], "data:image/png;base64," + base64.b64encode(png).decode())])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--merged", required=True)
    ap.add_argument("--b15003", required=True)
    ap.add_argument("--slopes", required=True)
    ap.add_argument("--public", default="public")
    ap.add_argument("--state-png", help="also save the state map as a PNG file")
    a = ap.parse_args()

    m = pd.read_csv(a.merged, dtype={"county_fips": str})
    m["fips5"] = m.county_fips.str.zfill(5)
    e = pd.read_csv(a.b15003, dtype={"GEOID": str})
    e["fips5"] = e.GEOID.str[-5:]
    e["degree"] = e[[f"B15003_{i:03d}E" for i in range(22, 26)]].sum(axis=1) / e.B15003_001E
    m = m.merge(e[["fips5", "degree"]], on="fips5", how="left", validate="1:1").sort_values("fips5")
    assert len(m) == 3104 and m[["degree", "dem_2024", "dem_2020", "swing"]].notna().all().all()
    print("counties", len(m), "| r(degree, share)", round(m.degree.corr(m.dem_2024), 3),
          "| mean swing", round(100 * m.swing.mean(), 1), "| moved right", round((m.swing < 0).mean(), 3))
    county_maps(m, a.public)

    s = pd.read_csv(a.slopes)
    s["ab"] = s.state.map(ABBR)
    assert s.ab.notna().all() and len(s) == 45
    s = s[s.n >= 15]
    features = read_plot(f"{a.public}/map_2024.html")[1][0]["geojson"]["features"]
    state_page(s, features, a.public, a.state_png)
    print("states", len(s), "| not significant", s[s.p >= .05].ab.tolist())


if __name__ == "__main__":
    main()
