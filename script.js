$(function () {
  let places = [];
  let chart = null;
  let hideTimer = null;
  let favs = [];
  try { favs = JSON.parse(localStorage.getItem("favs") || "[]"); } catch (e) { favs = []; }

  function saveFavs() {
    try { localStorage.setItem("favs", JSON.stringify(favs)); } catch (e) { /* 저장 불가 환경은 무시 */ }
  }

  // ===== 상태 안내: loading / error / empty / ok =====
  function showStatus(type, msg, autoHideMs) {
    clearTimeout(hideTimer);
    $("#status").stop(true, true)
      .removeClass("loading error empty ok").addClass(type)
      .text(msg).fadeIn(150);
    if (autoHideMs) hideTimer = setTimeout(function () { $("#status").fadeOut(200); }, autoHideMs);
  }

  // ===== 비동기 통신: fetch로 JSON 조회 =====
  async function load() {
    showStatus("loading", "맛집 정보를 불러오는 중입니다...");
    try {
      const res = await fetch("data.json");
      if (!res.ok) throw new Error("HTTP " + res.status);
      places = await res.json();
      initAreas();
      initCategories();
      render();
    } catch (e) {
      showStatus("error", "데이터를 불러오지 못했습니다. 잠시 후 새로고침해 주세요. (" + e.message + ")");
    }
  }

  function initAreas() {
    const order = ["월계동", "공릉동", "하계동", "중계동", "상계동"];
    const found = [...new Set(places.map(function (p) { return p.area; }))];
    found.sort(function (a, b) {
      const ia = order.indexOf(a), ib = order.indexOf(b);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
    found.forEach(function (a) { $("#area").append($("<option>").val(a).text(a)); });
  }

  function initCategories() {
    [...new Set(places.map(function (p) { return p.category; }))].forEach(function (c) {
      $("#category").append($("<option>").val(c).text(c));
    });
  }

  // ===== 핵심 기능: 검색 / 필터·정렬 =====
  function filtered() {
    const q = $("#q").val().trim().toLowerCase();
    const area = $("#area").val();
    const cat = $("#category").val();
    const max = +$("#price").val();
    const onlyFav = $("#favOnly").is(":checked");
    const r = places.filter(function (p) {
      return (!q || p.name.toLowerCase().includes(q) || p.tags.some(function (t) { return t.includes(q); })) &&
        (!area || p.area === area) && (!cat || p.category === cat) && p.price <= max &&
        (!onlyFav || favs.includes(p.id));
    });
    const s = $("#sort").val();
    if (s === "rating") r.sort(function (a, b) { return b.rating - a.rating; });
    if (s === "priceAsc") r.sort(function (a, b) { return a.price - b.price; });
    if (s === "name") r.sort(function (a, b) { return a.name.localeCompare(b.name, "ko"); });
    return r;
  }

  function metaText(p) {
    return p.category + " · " + p.area + " · " + p.price.toLocaleString() + "원 · 평점 " + p.rating;
  }

  // ===== DOM 조작: 목록 렌더링 =====
  function render() {
    const r = filtered();
    const $list = $("#list").empty();
    $("#pickResult").hide();
    if (r.length === 0) {
      showStatus("empty", "조건에 맞는 가게가 없어요. 가격이나 종류를 바꿔 보세요.");
    } else {
      showStatus("ok", r.length + "곳을 찾았어요.", 1500);
    }
    r.forEach(function (p) {
      const $li = $('<li class="item" tabindex="0" role="button"><h3></h3><span class="meta"></span>' +
        '<button type="button" class="fav" aria-label="즐겨찾기">★</button></li>');
      $li.attr("data-id", p.id);
      $li.find("h3").text(p.name);
      $li.find(".meta").text(metaText(p));
      const on = favs.includes(p.id);
      $li.find(".fav").toggleClass("on", on).attr("aria-pressed", on);
      $list.append($li.hide());
    });
    // 순차적으로 펼쳐지는 효과
    $list.children().each(function (i) { $(this).delay(i * 40).slideDown(160); });
    drawChart(r);
  }

  // ===== 외부 라이브러리: Chart.js (필터 결과를 차트로 시각화) =====
  function drawChart(list) {
    const count = {};
    list.forEach(function (p) { count[p.category] = (count[p.category] || 0) + 1; });
    const data = {
      labels: Object.keys(count),
      datasets: [{ data: Object.values(count),
        backgroundColor: ["#1f6f55", "#e0a526", "#5b9e8a", "#c8553d", "#7a8cc4", "#9c8f6a"] }]
    };
    if (chart) { chart.data = data; chart.update(); }
    else chart = new Chart($("#chart")[0], { type: "doughnut", data: data,
      options: { plugins: { legend: { position: "bottom" } } } });
  }

  // ===== 상세 모달 =====
  function openModal(id) {
    const p = places.find(function (x) { return x.id === id; });
    if (!p) return;
    const $c = $("#modalContent").empty();
    $("<h2>").text(p.name).appendTo($c);
    $("<p>").addClass("meta").text(metaText(p)).appendTo($c);
    $("<p>").text(p.desc).appendTo($c);
    p.tags.forEach(function (t) { $("<span>").addClass("tag").text("#" + t).appendTo($c); });
    $("#modal").hide().removeAttr("hidden").fadeIn(200);
    $("#close").trigger("focus");
  }
  function closeModal() { $("#modal").fadeOut(150); }

  // ===== 이벤트 처리 =====
  $("#q").on("input", render);
  $("#area, #category, #sort, #favOnly").on("change", render);
  $("#price").on("input", function () { $("#priceLabel").text(this.value); render(); });

  // 이벤트 위임: 동적으로 만든 목록 항목에 연결
  $("#list").on("click", ".fav", function (e) {
    e.stopPropagation();
    const id = +$(this).closest(".item").data("id");
    const added = !favs.includes(id);
    favs = added ? favs.concat(id) : favs.filter(function (x) { return x !== id; });
    saveFavs();
    $(this).toggleClass("on", added).attr("aria-pressed", added);
    showStatus("ok", added ? "즐겨찾기에 추가했어요." : "즐겨찾기에서 뺐어요.", 1200);
    if ($("#favOnly").is(":checked")) render();
  });
  $("#list").on("click", ".item", function () { openModal(+$(this).data("id")); });
  $("#list").on("keydown", ".item", function (e) {
    if (e.target === this && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openModal(+$(this).data("id")); }
  });
  $("#close").on("click", closeModal);
  $("#modal").on("click", function (e) { if (e.target === this) closeModal(); });
  $(document).on("keydown", function (e) { if (e.key === "Escape") closeModal(); });

  // ===== jQuery 확장: 랜덤 추천 (체이닝 + 큐 + 애니메이션) =====
  $("#pick").on("click", function () {
    const r = filtered();
    if (r.length === 0) { showStatus("empty", "추천할 가게가 없어요. 조건을 바꿔 보세요.", 2500); return; }
    const p = r[Math.floor(Math.random() * r.length)];
    $("#pickResult").stop(true, true).slideUp(120).queue(function (next) {
      $(this).empty()
        .append($("<strong>").text("오늘은 " + p.name + "!"))
        .append($("<span>").addClass("meta").text(metaText(p)))
        .append($("<button>").attr("type", "button").addClass("more").attr("data-id", p.id).text("자세히 보기"));
      next();
    }).slideDown(250);

    $(".item").removeClass("picked");
    const $target = $('.item[data-id="' + p.id + '"]').addClass("picked");
    $("html, body").animate({ scrollTop: Math.max($target.offset().top - 160, 0) }, 400);
    $target.delay(3000).queue(function (next) { $(this).removeClass("picked"); next(); });
  });
  $("#pickResult").on("click", ".more", function () { openModal(+$(this).data("id")); });

  load();
});
