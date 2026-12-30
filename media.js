/* Reels and media gallery.
   Reads media.json and fills every element marked data-media-grid.
     data-types="reel,video"  only these kinds (default: all)
     data-limit="4"           show at most this many (default: all)
   A grid's surrounding data-media-section stays hidden until it has something to show.

   media.json is a list, in the order to show. Each item:
     type     "reel" (tall video), "video" (wide video) or "photo"
     title    shown on the tile
     src      the video or image file, e.g. "media/reels/perek-1.mp4"
     poster   optional cover image for a video
     youtube  optional YouTube link, used in place of src for a long video */
(function(){
  var grids = document.querySelectorAll('[data-media-grid]');
  if(!grids.length || !window.fetch) return;

  var KINDS = {reel: 1, video: 1, photo: 1};
  var dlg = null, body = null;

  function el(tag, cls){
    var n = document.createElement(tag);
    if(cls) n.className = cls;
    return n;
  }
  function youtubeId(url){
    var m = String(url || '').match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/)([\w-]{11})/);
    return m ? m[1] : '';
  }
  function playIcon(){
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    var path = document.createElementNS(ns, 'path');
    path.setAttribute('d', 'M7 4l13 8-13 8z');
    svg.appendChild(path);
    var wrap = el('span', 'm-play');
    wrap.appendChild(svg);
    return wrap;
  }

  function cover(item){
    var yt = youtubeId(item.youtube);
    var picture = item.poster || (item.type === 'photo' ? item.src : '') || (yt ? 'https://i.ytimg.com/vi/' + yt + '/hqdefault.jpg' : '');
    if(picture){
      var img = el('img');
      img.src = picture;
      img.alt = '';
      img.loading = 'lazy';
      return img;
    }
    if(item.src){
      // No cover image: show the video's own first frame.
      var v = el('video');
      v.muted = true;
      v.playsInline = true;
      v.preload = 'metadata';
      v.src = item.src + '#t=0.1';
      v.tabIndex = -1;
      return v;
    }
    return null;
  }

  function tile(item){
    var b = el('button', 'm-tile m-' + item.type + (item.sample ? ' m-sample' : ''));
    b.type = 'button';
    b.setAttribute('aria-haspopup', 'dialog');
    b.setAttribute('aria-label', (item.type === 'photo' ? 'View: ' : 'Play: ') + (item.title || 'media'));
    var c = cover(item);
    if(c) b.appendChild(c);
    if(item.type !== 'photo') b.appendChild(playIcon());
    if(item.title){
      var cap = el('span', 'm-cap');
      cap.textContent = item.title;
      b.appendChild(cap);
    }
    b.addEventListener('click', function(){ open(item); });
    return b;
  }

  function build(){
    dlg = el('dialog', 'm-view');
    var close = el('button', 'm-view-close');
    close.type = 'button';
    close.setAttribute('aria-label', 'Close');
    close.textContent = '\u00D7';
    close.addEventListener('click', shut);
    body = el('div', 'm-view-body');
    dlg.appendChild(close);
    dlg.appendChild(body);
    dlg.addEventListener('click', function(e){ if(e.target === dlg) shut(); });
    dlg.addEventListener('close', function(){ body.textContent = ''; });
    document.body.appendChild(dlg);
  }
  function open(item){
    if(!dlg) build();
    body.textContent = '';
    dlg.setAttribute('aria-label', item.title || 'Media');
    var yt = youtubeId(item.youtube);
    if(yt){
      var f = el('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + yt + '?autoplay=1&rel=0';
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.allowFullscreen = true;
      f.title = item.title || 'Video';
      body.appendChild(f);
    } else if(item.type !== 'photo' && item.src){
      var v = el('video');
      v.controls = true;
      v.playsInline = true;
      v.autoplay = true;
      if(item.poster) v.poster = item.poster;
      v.src = item.src;
      body.appendChild(v);
    } else {
      var img = el('img');
      img.src = item.src || item.poster || '';
      img.alt = item.title || '';
      body.appendChild(img);
    }
    if(dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }
  function shut(){
    body.textContent = '';
    if(dlg.close) dlg.close(); else dlg.removeAttribute('open');
  }

  fetch('media.json', {cache: 'no-cache'})
    .then(function(r){ if(!r.ok) throw new Error('media'); return r.json(); })
    .then(function(list){
      list = (Array.isArray(list) ? list : []).filter(function(i){ return i && KINDS[i.type]; });
      Array.prototype.forEach.call(grids, function(grid){
        var types = grid.getAttribute('data-types');
        var limit = parseInt(grid.getAttribute('data-limit'), 10) || 0;
        var items = list;
        if(types){
          var want = types.split(',');
          items = list.filter(function(i){ return want.indexOf(i.type) >= 0; });
        }
        if(limit) items = items.slice(0, limit);
        if(!items.length) return;
        items.forEach(function(i){ grid.appendChild(tile(i)); });
        var section = grid.closest('[data-media-section]');
        if(section) section.hidden = false;
      });
      var empty = document.getElementById('media-empty');
      if(empty) empty.hidden = list.length > 0;
    })
    .catch(function(){});
})();
