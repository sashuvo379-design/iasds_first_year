(function () {
  try {
    var t = localStorage.getItem('iasds_theme_v1');
    if (t !== 'light' && t !== 'dark') {
      t = 'light';
    }
    document.documentElement.dataset.theme = t;
    if (t === 'dark') document.documentElement.classList.add('dark');
    var fs = JSON.parse(localStorage.getItem('iasds_font_size_v1') || '"md"');
    var lh = JSON.parse(localStorage.getItem('iasds_line_height_v1') || '"normal"');
    var fm = JSON.parse(localStorage.getItem('iasds_focus_mode_v1') || 'false');
    var sc = JSON.parse(localStorage.getItem('iasds_sidebar_collapsed_v1') || 'false');
    var tc = JSON.parse(localStorage.getItem('iasds_toc_collapsed_v1') || 'false');
    document.documentElement.dataset.fontSize = fs;
    document.documentElement.dataset.lineHeight = lh;
    document.documentElement.dataset.focusMode = fm ? 'true' : 'false';
    document.documentElement.dataset.sidebarCollapsed = sc ? 'true' : 'false';
    document.documentElement.dataset.tocCollapsed = tc ? 'true' : 'false';
    var vm = localStorage.getItem('iasds_view_mode_v1');
    var narrowDevice = Math.min(window.innerWidth || 1024, screen.width || 1024) <= 768;
    if (vm !== 'mobile' && vm !== 'desktop') {
      vm = narrowDevice ? 'mobile' : 'desktop';
    }
    document.documentElement.dataset.view = vm;
    if (narrowDevice && vm === 'desktop') {
      var vp = document.querySelector('meta[name="viewport"]');
      if (vp) vp.setAttribute('content', 'width=1120');
    }
  } catch (e) {}
})();
