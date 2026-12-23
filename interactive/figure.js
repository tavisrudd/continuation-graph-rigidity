'use strict';
// Working figures for "Reconstructing Projective Frames from Their Continuation Graphs".
// powers: power maps of the 13-element field applied to the two coordinates (after Theorem 1.1).
// swap:   the graph automorphism at q = 5 that no semilinear map induces (after Proposition 9.1).
function createPlateControls($, element) {
  const SVG = 'http://www.w3.org/2000/svg';
  const NAMES = ['x', 'y', 'x/y', '(x−1)/(y−1)'];
  let current = null;

  // The normal form of the paper over a prime field: the legal points and their four-coordinate words.
  function model(q) {
    const power = (a, k) => { let r = 1; for (let i = 0; i < k; i++) r = r * a % q; return r; };
    const divide = (a, b) => a * power(b, q - 2) % q;
    const word = ([x, y]) => [x, y, divide(x, y), divide(x - 1, y - 1)];
    const points = [];
    for (let x = 2; x < q; x++) for (let y = 2; y < q; y++) if (x !== y) points.push([x, y]);
    return { power, word, points };
  }
  const shown = w => '(' + w.join(', ') + ')';
  const adjacent = (v, w) => v.some((a, i) => a === w[i]);

  function drawn(name, attributes, text) {
    const el = document.createElementNS(SVG, name);
    for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value);
    if (text !== undefined) el.textContent = text;
    return el;
  }

  // A row of buttons of which one is pressed.
  function choice(row, items, get, set) {
    row.append(...items.map(([value, label]) => {
      const b = element('button', label);
      b.type = 'button';
      b.dataset.value = String(value);
      b.onclick = () => { set(value); current.draw(); };
      return b;
    }));
    return () => { for (const b of row.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.value === String(get()))); };
  }

  function powers(box) {
    box.innerHTML =
      '<p>Raise both coordinates of every legal point over 𝔽₁₃ to the same power k. Is each position of the word then only relabelled?</p>' +
      '<div class="figure-controls" id="power" role="group" aria-label="Power map"></div>' +
      '<div class="figure-controls" id="position" role="group" aria-label="Position in the word"></div>' +
      '<svg class="map-svg" viewBox="0 0 460 196" role="img"></svg>' +
      '<div class="figure-controls"><label for="old">Old label</label>' +
      '<input id="old" type="range" min="2" max="12" step="1"><span id="oldValue"></span></div>' +
      '<p id="result" class="figure-result" role="status"></p>' +
      '<table><thead><tr><th>Point</th><th>Word</th><th>Image</th><th>Word of the image</th></tr></thead><tbody id="words"></tbody></table>' +
      '<p id="edges"></p>';
    const { power, word, points } = model(13);
    const words = points.map(word);
    let k = 5, position = 0, old = 7;
    const el = id => box.querySelector('#' + id);
    const pressed = [
      choice(el('power'), [[1, 'k = 1'], [5, 'k = 5'], [7, 'k = 7'], [11, 'k = 11']], () => k, v => { k = v; }),
      choice(el('position'), NAMES.map((name, i) => [i, name]), () => position, v => { position = v; }),
    ];
    el('old').oninput = () => { old = Number(el('old').value); draw(); };

    function draw() {
      pressed.forEach(update => update());
      el('old').value = old;
      el('oldValue').textContent = old;
      const image = points.map(([x, y]) => [power(x, k), power(y, k)]), after = image.map(word);
      // Where the points with each old label go, in the chosen position.
      const reached = new Map();
      words.forEach((w, i) => {
        if (!reached.has(w[position])) reached.set(w[position], new Set());
        reached.get(w[position]).add(after[i][position]);
      });
      const targets = [...reached.get(old)].sort((a, b) => a - b);
      const relabels = [...reached.values()].every(set => set.size === 1);
      const at = label => 30 + (label - 2) * 40;
      const svg = box.querySelector('.map-svg'), split = targets.length > 1 ? ' scattered' : '';
      svg.replaceChildren(drawn('text', { x: 230, y: 12, class: 'cap' }, 'label ' + NAMES[position] + ' before'),
        drawn('text', { x: 230, y: 184, class: 'cap' }, 'label ' + NAMES[position] + ' after'));
      for (const chosen of [false, true]) for (const [from, set] of reached) if ((from === old) === chosen) for (const to of set)
        svg.append(drawn('line', { x1: at(from), y1: 52, x2: at(to), y2: 144, class: chosen ? 'chosen' + split : '' }));
      for (let label = 2; label < 13; label++) {
        svg.append(drawn('text', { x: at(label), y: 37 }, label), drawn('text', { x: at(label), y: 159 }, label));
        if (label === old) svg.append(drawn('circle', { cx: at(label), cy: 37, r: 13, class: 'mark' }));
        if (targets.includes(label)) svg.append(drawn('circle', { cx: at(label), cy: 159, r: 13, class: 'mark' + split }));
      }
      const where = 'The ten points with ' + NAMES[position] + ' = ' + old;
      svg.setAttribute('aria-label', where + ' go to points with ' + NAMES[position] + ' = ' + targets.join(', ') + '.');
      el('result').classList.toggle('figure-warm', !relabels);
      el('result').classList.toggle('figure-cool', relabels);
      el('result').textContent = relabels
        ? where + ' all go to label ' + targets[0] + '. This position is only relabelled.'
        : where + ' scatter over ' + targets.length + ' labels. This position is not relabelled.';
      el('words').replaceChildren(...[[2, 3], [2, 4]].map(point => {
        const i = points.findIndex(p => p[0] === point[0] && p[1] === point[1]), row = element('tr', '');
        row.append(...[point, words[i], image[i], after[i]].map(value => element('td', shown(value))));
        return row;
      }));
      let edges = 0, lost = 0;
      for (let i = 0; i < words.length; i++) for (let j = 0; j < i; j++) if (adjacent(words[i], words[j])) {
        edges++;
        if (!adjacent(after[i], after[j])) lost++;
      }
      el('edges').textContent = lost
        ? 'Of the ' + edges + ' edges, ' + lost + ' are broken: their images agree in no position.'
        : 'All ' + edges + ' edges are kept. Of these four maps, only k = 1, the identity, does this.';
    }
    return { draw, save: () => ({ k, position, old }), restore: s => { ({ k, position, old } = s); draw(); } };
  }

  function swap(box) {
    box.innerHTML =
      '<p>Over 𝔽₅ there are six legal points. Opposite points are not adjacent; every other pair is.</p>' +
      '<div class="figure-controls" id="move" role="group" aria-label="Map"></div>' +
      '<div class="figure-controls" id="centre" role="group" aria-label="Centre class"></div>' +
      '<svg class="oct-svg" viewBox="0 0 460 290" role="img"></svg>' +
      '<p id="result" class="figure-result" role="status"></p>' +
      '<table><thead><tr><th>Trace</th><th>Image</th><th>Agrees in</th></tr></thead><tbody id="traces"></tbody></table>' +
      '<p id="edges"></p>';
    const { word, points } = model(5);
    const words = new Map(points.map(p => [String(p), word(p)]));
    const place = { '2,3': [130, 60], '3,4': [330, 230], '2,4': [330, 60], '4,2': [130, 230], '3,2': [60, 145], '4,3': [400, 145] };
    const pair = ['3,2', '4,3'];
    const label = p => '(' + p.replace(',', ', ') + ')';
    let swapped = true, centre = 0;
    const move = p => swapped && pair.includes(p) ? pair[1 - pair.indexOf(p)] : p;
    const agree = (p, r) => words.get(p).findIndex((a, i) => a === words.get(r)[i]);
    const names = [...words.keys()];
    const edges = names.flatMap((p, i) => names.slice(i + 1).filter(r => agree(p, r) >= 0).map(r => [p, r]));
    const el = id => box.querySelector('#' + id);
    const pressed = [
      choice(el('move'), [[false, 'Identity'], [true, 'Swap (3, 2) and (4, 3)']], () => swapped, v => { swapped = v; }),
      choice(el('centre'), NAMES.map((name, i) => [i, name]), () => centre, v => { centre = v; }),
    ];

    function draw() {
      pressed.forEach(update => update());
      const traces = edges.filter(([p, r]) => agree(p, r) === centre);
      const images = traces.map(edge => edge.map(move)), found = images.map(([p, r]) => agree(p, r));
      const line = ([p, r], cls) => drawn('line', { x1: place[p][0], y1: place[p][1], x2: place[r][0], y2: place[r][1], class: cls });
      const svg = box.querySelector('.oct-svg');
      svg.replaceChildren(...edges.map(edge => line(edge, 'edge')),
        ...images.map((edge, i) => line(edge, 'trace' + (found[i] === centre ? '' : ' moved'))));
      for (const p of names) {
        const [x, y] = place[p];
        svg.append(drawn('ellipse', { cx: x, cy: y, rx: 31, ry: 17, class: 'disc' + (move(p) === p ? '' : ' swapped') }),
          drawn('text', { x, y }, label(p)));
      }
      const kept = found.every(i => i === centre);
      svg.setAttribute('aria-label', 'Six points in a hexagon with twelve edges. The images of the three traces with constant ' +
        NAMES[centre] + ' are ' + images.map(edge => edge.map(label).join(' to ')).join(', ') + '.');
      el('traces').replaceChildren(...traces.map((edge, i) => {
        const row = element('tr', '');
        row.append(...[edge, images[i]].map(e => element('td', e.map(label).join(' '))), element('td', NAMES[found[i]]));
        return row;
      }));
      el('result').classList.toggle('figure-warm', !kept);
      el('result').classList.toggle('figure-cool', kept);
      el('result').textContent = kept
        ? 'The three traces with constant ' + NAMES[centre] + ' keep their centre.'
        : 'The images of the three traces with constant ' + NAMES[centre] + ' no longer share a centre.';
      const good = edges.filter(edge => agree(...edge.map(move)) >= 0).length;
      el('edges').textContent = 'The map keeps ' + good + ' of ' + edges.length + ' edges, so it is an automorphism of the graph.' +
        (swapped ? ' It mixes the four centre classes, so no semilinear map of the plane induces it.' : '');
    }
    return { draw, save: () => ({ swapped, centre }), restore: s => { ({ swapped, centre } = s); draw(); } };
  }

  const scenes = { powers, swap };
  const captions = {
    powers: 'Exact arithmetic on all 110 legal points over 𝔽₁₃. These four powers are the ones that permute the nonzero elements. A field automorphism would relabel every position, and over 𝔽₁₃ the only one is the identity, k = 1.',
    swap: 'The octahedral graph: six points with all pairs joined except three disjoint ones. Heavy edges are the images of one centre class, dashed when the shared position has changed.',
  };
  return {
    show(scene) {
      current = null;
      if (!scenes[scene]) return;
      const box = element('div', '', 'figure-body cgr');
      $('model').replaceChildren(box);
      $('caption').textContent = captions[scene];
      current = scenes[scene](box);
      current.scene = scene;
      current.draw();
    },
    save: () => current ? { scene: current.scene, state: current.save() } : null,
    restore(scene, saved) { if (current && saved?.scene === scene) current.restore(saved.state); },
  };
}
