/* ===== Len's Island Guide — Shared Interactive Logic ===== */
(function(){
  'use strict';

  /* ========== Sidebar Toggle ========== */
  window.toggleSidebar = function(){
    document.getElementById('sidebar').classList.toggle('open');
    document.querySelector('.sidebar-overlay').classList.toggle('open');
  };

  /* ========== Dark Mode ========== */
  window.toggleTheme = function(){
    const isLight = document.body.classList.toggle('light');
    const icon = document.getElementById('theme-icon');
    const label = document.getElementById('theme-label');
    if(isLight){
      icon.textContent = '☀️';
      if(label) label.textContent = (window.PAGE_LANG === 'en' ? 'Light Mode' : '亮色模式');
      localStorage.setItem('li_theme', 'light');
    } else {
      icon.textContent = '🌙';
      if(label) label.textContent = (window.PAGE_LANG === 'en' ? 'Dark Mode' : '暗色模式');
      localStorage.setItem('li_theme', 'dark');
    }
  };

  (function loadTheme(){
    const saved = localStorage.getItem('li_theme');
    if(saved === 'light'){
      document.body.classList.add('light');
      var icon = document.getElementById('theme-icon');
      var label = document.getElementById('theme-label');
      if(icon) icon.textContent = '☀️';
      if(label) label.textContent = (window.PAGE_LANG === 'en' ? 'Light Mode' : '亮色模式');
    }
  })();

  /* ========== Back to Top ========== */
  var backToTop = document.getElementById('back-to-top');
  if(backToTop){
    window.addEventListener('scroll', function(){ backToTop.classList.toggle('visible', window.scrollY > 400); });
    window.scrollToTop = function(){ window.scrollTo({ top: 0, behavior: 'smooth' }); };
  }

  /* ========== Search (page-level) ========== */
  window.doSearch = function(){
    var input = document.getElementById('search-input');
    var q = (input ? input.value : '').trim().toLowerCase();
    var clearBtn = document.getElementById('search-clear');
    var noResults = document.getElementById('no-results');
    var allCards = document.querySelectorAll('.res-card, #codexGallery .item, .card');
    var toolChip = document.querySelector('#resChips .chip.active');
    var categoryChip = document.querySelector('#codexChips .chip.active');
    var totalVisible = 0;

    if(clearBtn) clearBtn.classList.toggle('visible', q.length > 0);

    allCards.forEach(function(card){
      card.querySelectorAll('.search-highlight').forEach(function(h){ h.replaceWith(h.textContent); });
      var text = card.textContent.toLowerCase();
      var item = window.CODEX_ITEMS && window.CODEX_ITEMS[card.dataset.item];
      if(item){
        text += ' ' + [item.n, item.n_en, item.src, item.src_en, item.use, item.use_en, item.drop, item.drop_en].join(' ').toLowerCase();
      }
      var matchesTool = !toolChip || !card.classList.contains('res-card') || toolChip.dataset.rtool === '全部' || toolChip.dataset.rtool === 'All' || (card.dataset.tools || '').indexOf(toolChip.dataset.rtool) !== -1;
      var matchesCategory = !categoryChip || !card.classList.contains('item') || categoryChip.dataset.cat === '全部' || categoryChip.dataset.cat === 'All' || card.dataset.cat === categoryChip.dataset.cat;
      var matches = text.includes(q) && matchesTool && matchesCategory;
      card.classList.remove('hidden');
      card.style.display = matches ? '' : 'none';
      if(matches){
        totalVisible++;
        if(q) highlightInCard(card, q);
      }
    });

    if(noResults) noResults.classList.toggle('visible', totalVisible === 0);
  };

  function highlightInCard(card, query){
    var walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT, {
      acceptNode: function(n){ return n.textContent.toLowerCase().includes(query) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT; }
    });
    var nodes = [];
    while(walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function(node){
      if(node.parentNode.classList.contains('search-highlight')) return;
      var text = node.textContent;
      var regex = new RegExp('(' + escapeRegex(query) + ')', 'gi');
      var frag = document.createDocumentFragment();
      var lastIdx = 0, match;
      while((match = regex.exec(text)) !== null){
        frag.appendChild(document.createTextNode(text.slice(lastIdx, match.index)));
        var mark = document.createElement('mark');
        mark.className = 'search-highlight';
        mark.textContent = match[0];
        frag.appendChild(mark);
        lastIdx = regex.lastIndex;
      }
      if(lastIdx > 0){
        frag.appendChild(document.createTextNode(text.slice(lastIdx)));
        node.parentNode.replaceChild(frag, node);
      }
    });
  }

  function escapeRegex(s){ return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  window.clearSearch = function(){
    var inp = document.getElementById('search-input');
    if(inp){ inp.value = ''; inp.focus(); }
    window.doSearch();
  };

  /* Ctrl+K to focus search */
  document.addEventListener('keydown', function(e){
    if((e.ctrlKey || e.metaKey) && e.key === 'k'){
      e.preventDefault();
      var inp = document.getElementById('search-input');
      if(inp) inp.focus();
    }
    if(e.key === 'Escape'){
      var inp = document.getElementById('search-input');
      if(inp){ inp.blur(); window.clearSearch(); }
      var modal = document.getElementById('modalOverlay');
      if(modal) modal.classList.remove('show');
    }
  });

  /* ========== Global Search (Index only) ========== */
  var gsearchData = window.SEARCH_DATA;
  var gsInput = document.getElementById('globalSearch');
  var gsResults = document.getElementById('searchResults');
  if(gsInput && gsResults && gsearchData){
    gsInput.addEventListener('input', function(){
      var kw = gsInput.value.trim().toLowerCase();
      if(!kw){ gsResults.classList.remove('show'); return; }
      var matched = gsearchData.filter(function(s){
        return s.name.toLowerCase().includes(kw) || s.desc.toLowerCase().includes(kw);
      }).slice(0, 20);
      if(!matched.length){
        gsResults.innerHTML = '<div class="sr-empty">' + (window.PAGE_LANG === 'en' ? '😕 No results found' : '😕 没有找到结果') + '</div>';
        gsResults.classList.add('show'); return;
      }
      var groups = {};
      matched.forEach(function(s){ if(!groups[s.type]) groups[s.type] = []; groups[s.type].push(s); });
      var html = '';
      Object.entries(groups).forEach(function(e){
        var type = e[0], list = e[1];
        html += '<div class="sr-group-title">' + type + ' (' + list.length + ')</div>';
        html += list.map(function(s){
          return '<div class="sr-item" data-target="' + s.target + '" data-item="' + (s.data || '') + '">'
            + '<span class="e">' + s.emoji + '</span>'
            + '<div class="info"><b>' + s.name + '</b><small>' + s.desc + '</small></div>'
            + '<span class="badge">' + s.type + '</span></div>';
        }).join('');
      });
      gsResults.innerHTML = html;
      gsResults.classList.add('show');
    });
    gsResults.addEventListener('click', function(e){
      var item = e.target.closest('.sr-item');
      if(!item) return;
      var target = item.dataset.target;
      var itemId = item.dataset.item;
      gsResults.classList.remove('show');
      gsInput.value = '';
      if(itemId && window.openModal) window.openModal(itemId);
      if(target.charAt(0) === '#'){
        var el = document.querySelector(target);
        if(el) el.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.location.href = target;
      }
    });
    document.addEventListener('click', function(e){
      if(!e.target.closest('.gsearch-wrap')) gsResults.classList.remove('show');
    });
    document.addEventListener('keydown', function(e){
      if(e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'SELECT'){
        e.preventDefault(); gsInput.focus();
      }
    });
  }

  /* ========== Modal (Item Detail) ========== */
  if(window.CODEX_ITEMS){
    window.openModal = function(itemId){
      var it = window.CODEX_ITEMS[itemId];
      if(!it) return;
      /* Track seen */
      var seen = JSON.parse(localStorage.getItem('li_codex_seen') || '[]');
      if(seen.indexOf(itemId) === -1){ seen.push(itemId); localStorage.setItem('li_codex_seen', JSON.stringify(seen)); }
      /* Update gallery opacity */
      document.querySelectorAll('.item[data-item]').forEach(function(el){
        el.classList.toggle('seen', seen.indexOf(el.dataset.item) === -1);
      });
      updateCodexProgress();
      var L = window.PAGE_LANG === 'en';
      var labels = L ? { src:'Source', use:'Use', drop:'Drops From', cat:'Category' }
                     : { src:'来源', use:'用途', drop:'掉落自', cat:'类别' };
      var rarityName = L ? {1:'Common',2:'Uncommon',3:'Rare',4:'Epic'} : {1:'常见',2:'普通',3:'稀有',4:'史诗'};
      document.getElementById('modalContent').innerHTML =
        '<div class="modal-head">'
        + '<span class="e">' + it.e + '</span>'
        + '<div><h3>' + (L ? it.n_en : it.n) + '</h3><span class="rarity-tag tier-' + it.rarity + '">' + rarityName[it.rarity] + '</span></div>'
        + '<button class="modal-close" id="modalClose">✕</button></div>'
        + '<div class="modal-body">'
        + '<div class="modal-row"><span class="lbl">' + labels.src + '</span><span class="val">' + (L ? it.src_en : it.src) + '</span></div>'
        + '<div class="modal-row"><span class="lbl">' + labels.use + '</span><span class="val">' + (L ? it.use_en : it.use) + '</span></div>'
        + '<div class="modal-row"><span class="lbl">' + labels.drop + '</span><span class="val">' + (L ? it.drop_en : it.drop) + '</span></div>'
        + '<div class="modal-row"><span class="lbl">' + labels.cat + '</span><span class="val">' + (L ? it.c_en : it.c) + '</span></div></div>';
      document.getElementById('modalOverlay').classList.add('show');
      document.getElementById('modalClose').onclick = function(){ document.getElementById('modalOverlay').classList.remove('show'); };
    };
    document.getElementById('modalOverlay').addEventListener('click', function(e){
      if(e.target.id === 'modalOverlay') document.getElementById('modalOverlay').classList.remove('show');
    });
    /* Gallery click */
    var gallery = document.getElementById('codexGallery');
    if(gallery){
      gallery.addEventListener('click', function(e){
        var itemEl = e.target.closest('[data-item]');
        if(itemEl) window.openModal(itemEl.dataset.item);
      });
      /* Init codex items as seen-status */
      var seen = JSON.parse(localStorage.getItem('li_codex_seen') || '[]');
      document.querySelectorAll('.item[data-item]').forEach(function(el){
        if(seen.indexOf(el.dataset.item) === -1) el.classList.add('seen');
      });
      updateCodexProgress();
    }
  }

  function updateCodexProgress(){
    var seen = JSON.parse(localStorage.getItem('li_codex_seen') || '[]');
    var total = Object.keys(window.CODEX_ITEMS || {}).length;
    if(!total) return;
    var pct = Math.round(seen.length / total * 100);
    var fill = document.getElementById('codexProgress');
    var txt = document.getElementById('codexPct');
    if(fill) fill.style.width = pct + '%';
    if(txt) txt.textContent = pct + '%';
  }

  /* ========== Chip Filters ========== */
  (function initChips(){
    /* Resources filter */
    var resChips = document.getElementById('resChips');
    if(resChips){
      resChips.addEventListener('click', function(e){
        if(e.target.classList.contains('chip')){
          resChips.querySelectorAll('.chip').forEach(function(c){ c.classList.remove('active'); });
          e.target.classList.add('active');
          window.doSearch();
        }
      });
    }
    /* Codex filter */
    var codexChips = document.getElementById('codexChips');
    if(codexChips){
      codexChips.addEventListener('click', function(e){
        if(e.target.classList.contains('chip')){
          codexChips.querySelectorAll('.chip').forEach(function(c){ c.classList.remove('active'); });
          e.target.classList.add('active');
          window.doSearch();
        }
      });
    }
  })();

  /* ========== Farm Calculator ========== */
  if(window.FARM_DATA){
    var g = window.PAGE_LANG === 'en' ? 'g' : '金';
    var pd = window.PAGE_LANG === 'en' ? 'g/d' : '金/天';
    var dLbl = window.PAGE_LANG === 'en' ? 'd' : '天';
    var tba = window.PAGE_LANG === 'en' ? 'TBA' : '待补';
    var plotsLbl = window.PAGE_LANG === 'en' ? 'plots' : '块';
    var seasonsLbl = window.PAGE_LANG === 'en' ? 'seasons' : '季';
    var perCropLbl = window.PAGE_LANG === 'en' ? 'Profit per crop' : '每株利润';
    var effLbl = window.PAGE_LANG === 'en' ? 'Efficiency per crop' : '每株效率';
    var totalProfitLbl = window.PAGE_LANG === 'en' ? 'Total profit' : '总利润';
    var totalDaysLbl = window.PAGE_LANG === 'en' ? 'Total days' : '总天数';
    var dailyLbl = window.PAGE_LANG === 'en' ? 'Daily income' : '日均收入';

    window.calcFarm = function(){
      var ci = parseInt(document.getElementById('farmCrop').value);
      var plots = parseInt(document.getElementById('farmPlots').value) || 0;
      var seasons = parseInt(document.getElementById('farmSeasons').value) || 0;
      var c = window.FARM_DATA[ci];
      var hasData = c.days && c.seed !== null && c.sell !== null;
      var profitPerCrop = hasData ? (c.sell - c.seed) : tba;
      var totalProfit = hasData ? (c.sell - c.seed) * plots * seasons : tba;
      var totalDays = c.days ? c.days * seasons : tba;
      var perDay = hasData ? ((c.sell - c.seed) / c.days).toFixed(1) : tba;
      var perDayTotal = hasData ? ((c.sell - c.seed) * plots / c.days).toFixed(1) : tba;
      var pDayCls = hasData && parseFloat(perDay) >= 10 ? 'pos' : '';
      var pDayTotalCls = hasData && parseFloat(perDayTotal) >= 50 ? 'pos' : '';
      document.getElementById('farmResult').innerHTML =
        '<div class="rline"><span>' + perCropLbl + '</span><b>' + profitPerCrop + (typeof profitPerCrop === 'number' ? g : '') + '</b></div>'
        + '<div class="rline"><span>' + effLbl + '</span><b class="' + pDayCls + '">' + perDay + (typeof perDay === 'string' ? '' : pd) + '</b></div>'
        + '<div class="rline"><span>' + plots + plotsLbl + '×' + seasons + seasonsLbl + ' ' + totalProfitLbl + '</span><b class="big">' + totalProfit + (typeof totalProfit === 'number' ? g : '') + '</b></div>'
        + '<div class="rline"><span>' + totalDaysLbl + '</span><b>' + totalDays + (typeof totalDays === 'string' ? '' : dLbl) + '</b></div>'
        + '<div class="rline"><span>' + dailyLbl + '</span><b class="' + pDayTotalCls + '">' + perDayTotal + (typeof perDayTotal === 'string' ? '' : pd) + '</b></div>';
    };
    var fc = document.getElementById('farmCrop');
    var fp = document.getElementById('farmPlots');
    var fs = document.getElementById('farmSeasons');
    if(fc) fc.addEventListener('change', window.calcFarm);
    if(fp) fp.addEventListener('input', window.calcFarm);
    if(fs) fs.addEventListener('input', window.calcFarm);
  }

  /* ========== Building Calculator ========== */
  if(window.BUILD_DATA){
    var matTypesLbl = window.PAGE_LANG === 'en' ? 'types' : '种';
    window.calcBuild = function(){
      var bi = parseInt(document.getElementById('buildSelect').value);
      var qty = parseInt(document.getElementById('buildQty').value) || 1;
      var b = window.BUILD_DATA[bi];
      var rows = '';
      for(var mat in b.mats){
        var total = b.mats[mat] * qty;
        rows += '<div class="rline"><span>' + mat + '</span><b>' + b.mats[mat] + ' × ' + qty + ' = ' + total + '</b></div>';
      }
      document.getElementById('buildResult').innerHTML =
        '<div class="rline" style="margin-bottom:6px"><span><b>' + b.emoji + ' ' + (window.PAGE_LANG === 'en' ? b.name_en : b.name) + '</b></span><b>×' + qty + '</b></div>'
        + rows
        + '<div class="rline" style="border-top:2px solid var(--line);margin-top:6px;padding-top:8px"><span>' + (window.PAGE_LANG === 'en' ? 'Material types' : '材料种类') + '</span><b>' + Object.keys(b.mats).length + ' ' + matTypesLbl + '</b></div>';
    };
    var bs = document.getElementById('buildSelect');
    var bq = document.getElementById('buildQty');
    if(bs) bs.addEventListener('change', window.calcBuild);
    if(bq) bq.addEventListener('input', window.calcBuild);
  }

  /* ===== Init on load ===== */
  if(window.calcFarm) window.calcFarm();
  if(window.calcBuild) window.calcBuild();
})();
