(function () {
  var panel = document.getElementById("panel-news");
  if (!panel) return;
  var group = panel.querySelector(".topic-filters");
  if (!group) return;

  var buttons = group.querySelectorAll("button[data-topic-filter]");
  var filter = "all";

  function activeWaveRoot() {
    var morning = document.getElementById("wave-morning");
    var afternoon = document.getElementById("wave-afternoon");
    if (morning && afternoon && panel.contains(morning) && panel.contains(afternoon)) {
      if (!afternoon.hasAttribute("hidden")) return afternoon;
      if (!morning.hasAttribute("hidden")) return morning;
    }
    return panel;
  }

  function matches(node) {
    var threat = node.getAttribute("data-threat-intel") === "true";
    if (filter === "threat") return threat;
    if (filter === "tech") return !threat;
    return true;
  }

  function setHidden(node, hide) {
    if (!node) return;
    if (hide) node.setAttribute("hidden", "");
    else node.removeAttribute("hidden");
  }

  function apply() {
    var root = activeWaveRoot();
    var cards = root.querySelectorAll(".detail-card");
    var hotItems = root.querySelectorAll(".hot-list > li");
    var visibleCards = 0;
    var threat = 0;

    cards.forEach(function (card) {
      if (card.getAttribute("data-threat-intel") === "true") threat += 1;
      var on = matches(card);
      setHidden(card, !on);
      if (on) visibleCards += 1;
    });

    var visibleHot = 0;
    hotItems.forEach(function (item) {
      var on = matches(item);
      setHidden(item, !on);
      if (on) visibleHot += 1;
    });

    var hotSection = root.querySelector(".hot-picks");
    var hotList = root.querySelector(".hot-list");
    if (hotSection) setHidden(hotSection, visibleHot === 0);
    if (hotList) setHidden(hotList, visibleHot === 0);

    var cardsWrap = root.querySelector(".detail-cards");
    if (cardsWrap) setHidden(cardsWrap, visibleCards === 0);

    var empty = root.querySelector(".news-filter-empty");
    // Keep the wave's own "No entries yet." copy when the wave itself is empty.
    if (empty) setHidden(empty, cards.length === 0 || visibleCards !== 0);

    var all = cards.length;
    var tech = all - threat;
    buttons.forEach(function (button) {
      var topic = button.getAttribute("data-topic-filter");
      var count = topic === "threat" ? threat : topic === "tech" ? tech : all;
      var countEl = button.querySelector(".tab-count");
      if (countEl) countEl.textContent = String(count);
      button.setAttribute("aria-pressed", topic === filter ? "true" : "false");
    });
  }

  buttons.forEach(function (button) {
    button.addEventListener("click", function () {
      filter = button.getAttribute("data-topic-filter") || "all";
      apply();
    });
  });

  ["wave-morning", "wave-afternoon"].forEach(function (id) {
    var wave = document.getElementById(id);
    if (!wave || !panel.contains(wave) || typeof MutationObserver !== "function") return;
    new MutationObserver(apply).observe(wave, { attributes: true, attributeFilter: ["hidden"] });
  });

  apply();
})();
