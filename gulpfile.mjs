import gulp from "gulp";
import concat from "gulp-concat";
import template from "gulp-template";
import rename from "gulp-rename";
import terser from "gulp-terser";
import replace from "gulp-replace";
import zip from "gulp-zip";
import { deleteAsync } from "del";
import mergeStream from "merge-stream";
import { readFileSync } from "fs";

const pkg = JSON.parse(readFileSync("./package.json", "utf-8"));
const pluginConfig = JSON.parse(
  readFileSync("./fullcalendar.jquery.json", "utf-8"),
);

const meta = {
  ...pkg,
  ...pluginConfig,
  copyright: `${new Date().getFullYear()} Adam Shaw`,
};

// ---- Mirrors lumbar.json's "fullcalendar" module script order ----
const fullcalendarScripts = [
  "src/intro.js",
  "src/defaults.js",
  "src/main.js",
  "src/Calendar.js",
  "src/Header.js",
  "src/EventManager.js",
  "src/date_util.js",
  "src/util.js",
  "src/basic/MonthView.js",
  "src/basic/BasicWeekView.js",
  "src/basic/BasicDayView.js",
  "src/basic/BasicView.js",
  "src/basic/BasicEventRenderer.js",
  "src/agenda/AgendaWeekView.js",
  "src/agenda/AgendaDayView.js",
  "src/agenda/AgendaView.js",
  "src/agenda/AgendaEventRenderer.js",
  "src/common/View.js",
  "src/common/DayEventRenderer.js",
  "src/common/SelectionManager.js",
  "src/common/OverlayManager.js",
  "src/common/CoordinateGrid.js",
  "src/common/HoverListener.js",
  "src/common/HorizontalPositionCache.js",
  "src/outro.js",
];

const cssGroups = {
  "fullcalendar.css": [
    "src/main.css",
    "src/common/common.css",
    "src/basic/basic.css",
    "src/agenda/agenda.css",
  ],
  "fullcalendar.print.css": ["src/common/print.css"],
};

// ---------------------------------------------------------------------------
// clean
// ---------------------------------------------------------------------------
function clean() {
  return deleteAsync(["build/out", "build/archive", "dist"]);
}

// ---------------------------------------------------------------------------
// css: concat groups -> build/out/*.css
// ---------------------------------------------------------------------------
function buildCss() {
  const streams = Object.entries(cssGroups).map(([dest, files]) =>
    gulp.src(files).pipe(concat(dest)),
  );
  return mergeStream(...streams).pipe(gulp.dest("build/out"));
}

// ---------------------------------------------------------------------------
// js: concat + template vars -> build/out/fullcalendar.js, gcal.js
// ---------------------------------------------------------------------------
function buildFullcalendarJs() {
  return gulp
    .src(fullcalendarScripts)
    .pipe(template({ meta }))
    .pipe(concat("fullcalendar.js"))
    .pipe(gulp.dest("build/out"));
}

function buildGcalJs() {
  return gulp
    .src("src/gcal/gcal.js")
    .pipe(template({ meta }))
    .pipe(rename("gcal.js"))
    .pipe(gulp.dest("build/out"));
}

const buildJs = gulp.parallel(buildFullcalendarJs, buildGcalJs);

// ---------------------------------------------------------------------------
// minify: build/out/*.js -> build/out/*.min.js
// ---------------------------------------------------------------------------
function minifyJs() {
  return gulp
    .src(["build/out/fullcalendar.js", "build/out/gcal.js"])
    .pipe(terser({ format: { comments: /^!/ } }))
    .pipe(rename({ suffix: ".min" }))
    .pipe(gulp.dest("build/out"));
}

// ---------------------------------------------------------------------------
// archive: assemble build/archive/ (fullcalendar files, jquery, jquery-ui, cupertino, license)
// ---------------------------------------------------------------------------
function archiveModules() {
  return gulp
    .src([
      "build/out/fullcalendar.js",
      "build/out/fullcalendar.min.js",
      "build/out/fullcalendar.css",
      "build/out/fullcalendar.print.css",
      "build/out/gcal.js",
      "build/out/gcal.min.js",
    ])
    .pipe(gulp.dest("build/archive/fullcalendar"));
}

function archiveJquery() {
  return gulp
    .src("node_modules/jquery/dist/jquery.min.js")
    .pipe(gulp.dest("build/archive/lib"));
}

function archiveJqueryUi() {
  return gulp
    .src("node_modules/jquery-ui/dist/jquery-ui.min.js")
    .pipe(gulp.dest("build/archive/lib"));
}

function archiveCupertinoTheme() {
  return gulp
    .src("node_modules/jquery-ui/dist/themes/cupertino/**/*")
    .pipe(gulp.dest("build/archive/demos/cupertino"));
}

function archiveMisc() {
  return gulp
    .src(["license.txt", "changelog.txt"], { allowEmpty: true })
    .pipe(gulp.dest("build/archive"));
}

// ---------------------------------------------------------------------------
// demos: copy demos into archive, rewriting paths to work standalone
// ---------------------------------------------------------------------------
function archiveDemos() {
  return gulp
    .src("demos/**/*")
    .pipe(
      replace("../node_modules/jquery/dist/jquery.js", "../lib/jquery.min.js"),
    )
    .pipe(
      replace(
        "../node_modules/jquery-ui/dist/jquery-ui.js",
        "../lib/jquery-ui.min.js",
      ),
    )
    .pipe(
      replace(
        "../node_modules/jquery-ui/dist/themes/cupertino/",
        "../cupertino/",
      ),
    )
    .pipe(replace("../build/out/", "../fullcalendar/"))
    .pipe(replace("fullcalendar.js", "fullcalendar.min.js"))
    .pipe(gulp.dest("build/archive/demos"));
}

const archive = gulp.parallel(
  archiveModules,
  archiveJquery,
  archiveJqueryUi,
  archiveCupertinoTheme,
  archiveMisc,
  archiveDemos,
);

// ---------------------------------------------------------------------------
// zip: build/archive/ -> dist/fullcalendar-<version>.zip
// ---------------------------------------------------------------------------
function zipArchive() {
  return gulp
    .src("build/archive/**/*", { base: "build/archive" })
    .pipe(
      rename((path) => {
        path.dirname = `${meta.name}-${meta.version}/${path.dirname}`;
      }),
    )
    .pipe(zip(`${meta.name}-${meta.version}.zip`))
    .pipe(gulp.dest("dist"));
}

// ---------------------------------------------------------------------------
const build = gulp.series(
  clean,
  gulp.parallel(buildCss, buildJs),
  minifyJs,
  archive,
  zipArchive,
);

export { clean, buildCss, buildJs, minifyJs, archive, zipArchive, build };
export default build;
