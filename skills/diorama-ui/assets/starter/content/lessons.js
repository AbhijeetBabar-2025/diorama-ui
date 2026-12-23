/* Example content. Replace this file. A step's `scene` is a patch on the step before it. */
(function (D) {
  const kw = (n) => n.toFixed(1) + ' kW';
  D.lesson({
    id: 'solar-day', group: 'Energy at home', title: 'A House That Runs on Sunlight', short: 'Solar house', icon: 'house', iconSpec: { lit: 1 }, minutes: 4, level: 'Beginner',
    summary: 'Follow the power from the roof panel to the lamp, then make the sun go down and see what still works.',
    metrics: [{ id: 'sun', label: 'Solar output' }, { id: 'bat', label: 'Battery' }, { id: 'grid', label: 'From the grid' }],
    legend: [{ kind: 'energy', text: 'electric power' }],
    goals: [{ text: 'What the panel and inverter each do', step: 2 }, { text: 'Where spare power goes', step: 3 }, { text: 'What happens after dark', step: 5 }],
    state: { sun: 80, lamp: true, level: 0.45 },
    controls: [{ id: 'sun', type: 'slider', label: 'Sunlight', min: 0, max: 100, step: 5, unit: '%' }, { id: 'lamp', type: 'toggle', label: 'Turn lamp on', labelOn: 'Turn lamp off' }],
    play: { title: 'Move the sun', text: 'Drag the slider, or click the lamp on the stage.' },
    // tick() runs while playing. Round what you return, so the stage only redraws on a real change.
    tick(s, dt, step) { if (step < 2) return null; const net = (s.sun / 100) * 5 - (s.lamp ? 1.4 : 0.4); return { level: Math.max(0, Math.min(1, s.level + net * dt * 0.02)) }; },
    react(s, step) {
      const p = (s.sun / 100) * 5, use = s.lamp ? 1.4 : 0.4, net = p - use, bat = step >= 2 && s.level > 0.01, fromBat = bat && net < 0, grid = net < 0 && !bat, on = p >= use || bat || (step >= 3 && grid);
      return {
        entities: { sun: { power: s.sun / 100, at: [-8, 0, 2 + s.sun / 40], dim: s.sun < 5 }, panel: { lit: s.sun > 40 }, inv: { on: p > 0 || on, screen: p.toFixed(1) }, home: { lit: s.lamp && on }, lamp: { lit: s.lamp && on }, bat: { level: Math.round(s.level * 20) / 20 } },
        flows: { p1: { rate: p / 3 }, p2: { rate: on ? use * 0.6 : 0 }, p3: { rate: on && s.lamp ? 0.7 : 0 }, charge: { rate: net > 0 ? net / 4 : fromBat ? 0.5 : 0, route: net > 0 ? ['ib'] : ['-ib'] }, imp: { rate: grid ? 0.7 : net > 0 && s.level > 0.99 ? 0.6 : 0, route: grid ? ['gi'] : ['-gi'] } },
        metrics: { sun: { v: kw(p), level: p > 1.5 ? 'good' : 'warn' }, ...(step >= 2 && { bat: { v: Math.round(s.level * 100) + '%', level: s.level < 0.2 ? 'bad' : 'good' } }), ...(step >= 3 && { grid: { v: kw(grid ? -net : 0), level: grid ? 'warn' : 'good' } }) },
      };
    },
    steps: [
      { short: 'Sun', title: 'Light lands on the panel', tag: 'Setup', body: ['A solar panel turns light straight into electricity. No moving parts, no heat, no fuel.', 'More light means more power. Clouds and low sun cut it quickly.'],
        scene: { entities: { sun: { prop: 'sun', at: [-8, 0, 4] }, panel: { prop: 'solar', at: [-5, 0], label: 'solar panel' } } }, metrics: { sun: 0 } },
      { short: 'Inverter', title: 'The inverter makes it usable', tag: 'Key idea', body: ['Panels make direct current. Homes use alternating current. The <b>inverter</b> converts one to the other.', 'Its screen shows how many kilowatts are passing through right now.'],
        scene: { entities: { inv: { prop: 'machine', at: [0, 0], label: 'inverter' }, home: { prop: 'house', at: [6.5, 0], label: 'home' }, lamp: { prop: 'lamp', at: [6.5, 5.5], label: 'lamp', act: { toggle: 'lamp' } } }, links: { pi: { from: 'panel', to: 'inv', style: 'pipe', color: 'hot' }, ih: { from: 'inv', to: 'home', style: 'pipe' }, hl: { from: 'home', to: 'lamp', style: 'pipe' } }, flows: { p1: { route: ['pi'], kind: 'energy' }, p2: { route: ['ih'], kind: 'energy' }, p3: { route: ['hl'], kind: 'energy' } } } },
      { short: 'Battery', title: 'Spare power is saved', tag: 'Key idea', body: ['At noon the panel makes more than the house needs. The extra fills a <b>battery</b>.', 'Watch the level climb while the sun is high.'], callout: { kind: 'tip', text: 'Pull the sunlight down to zero. The power flow turns round, and the battery starts feeding the house.' },
        scene: { entities: { bat: { prop: 'battery', at: [0, 6], label: 'battery' } }, links: { ib: { from: 'inv', to: 'bat', style: 'pipe', color: 'accent' } }, flows: { charge: { route: ['ib'], kind: 'energy' } } }, metrics: { bat: 0 } },
      { short: 'Grid', title: 'The grid is the backup', tag: 'Setup', body: ['Most solar homes stay connected to the <b>grid</b>. When sun and battery both run out, power is imported.', 'When the battery is full, spare power can flow the other way.'],
        scene: { entities: { grid: { prop: 'pylon', at: [0, -6], label: 'grid' } }, links: { gi: { from: 'grid', to: 'inv', style: 'pipe', color: 'hot' } }, flows: { imp: { route: ['gi'], kind: 'energy' } } }, metrics: { grid: 0 } },
      { short: 'Night', title: 'Now run the day yourself', tag: 'Your turn', tone: 'good', body: ['Take the sun to zero with the lamp on. The battery drains first, and only then does the grid step in.', 'Turn the lamp off and see how much longer the battery lasts.'], callout: { kind: 'fact', text: 'This model is simplified and sped up. A real home battery takes hours to fill or drain.' }, scene: {} },
    ],
    tabs: [{ title: 'Wiring', table: { head: ['From', 'To', 'What it carries'], rows: [['Panel', '<b>Inverter</b>', 'Direct current'], ['Inverter', '<b>Home</b>', 'Alternating current'], ['Inverter', '<b>Battery</b>', 'Spare power in, stored power out'], ['Grid', '<b>Inverter</b>', 'Backup power']] } },
      { title: 'Logic', intro: 'The order in which the house looks for power:', code: 'need = home + lamp\n\nif solar >= need:\n    use(solar)\n    store(solar - need)\nelif battery > 0:\n    use(battery)\nelse:\n    use(grid)' }],
  });

  D.lesson({
    id: 'chai-queue', group: 'Queues', title: 'Why the Chai Queue Explodes', short: 'Chai queue', icon: 'stall', minutes: 3, level: 'Beginner',
    summary: 'One kettle, one counter, and customers who do not arrive evenly. Find the point where the line stops shrinking.',
    metrics: [{ id: 'q', label: 'Waiting' }, { id: 'load', label: 'Counter busy' }, { id: 'served', label: 'Served' }], legend: [{ kind: 'coin', text: 'order' }, { kind: 'cup', text: 'cup of chai' }],
    goals: [{ text: 'What “load” means', step: 1 }, { text: 'Why 100% busy is a trap', step: 2 }],
    state: { rate: 30, two: false, q: 1, acc: 0, work: 0, served: 0 },
    controls: [{ id: 'rate', type: 'slider', label: 'Customers per minute', min: 10, max: 80, step: 5 }, { id: 'two', type: 'choice', label: 'Kettles', options: [{ v: false, label: 'One' }, { v: true, label: 'Two' }], steps: [2] }],
    play: { title: 'Run the stall', text: 'One kettle can serve 40 people a minute.' },
    tick(s, dt) {
      let { acc, work, q, served } = s; const cap = s.two ? 80 : 40;
      acc += (dt * s.rate) / 60 * 2; while (acc >= 1) { acc -= 1; q = Math.min(24, q + 1); }
      if (q) { work += (dt * cap) / 60 * 2; while (work >= 1 && q) { work -= 1; q -= 1; served += 1; } } else work = 0;
      return { acc, work, q, served };
    },
    react(s) {
      const cap = s.two ? 80 : 40, load = s.rate / cap, e = {};
      for (let i = 1; i <= 6; i++) e['p' + i] = { dim: i > s.q };
      return { entities: { ...e, kettle: { on: s.q > 0 }, kettle2: { on: s.two && s.q > 0, dim: !s.two }, p6: { dim: s.q < 6, label: s.q > 6 ? `+${s.q - 6} more` : '' } }, flows: { orders: { rate: s.rate / 45 }, cups: { rate: s.q ? cap / 60 : 0 }, cups2: { rate: s.two && s.q ? 0.67 : 0 } },
        metrics: { q: { v: s.q, level: s.q > 8 ? 'bad' : s.q > 4 ? 'warn' : 'good' }, load: { v: Math.min(100, Math.round(load * 100)) + '%', level: load >= 1 ? 'bad' : load > 0.8 ? 'warn' : 'good' }, served: s.served } };
    },
    steps: [
      { short: 'One kettle', title: 'The line keeps up, until it doesn’t', tag: 'Problem', tone: 'warn', body: ['People order at the counter and the kettle makes each cup. Below 40 customers a minute, the line clears.', 'Push the slider past 40 and wait. The line never recovers, however long you watch.'], callout: { kind: 'warn', text: 'At 100% busy there is no spare time to catch up, so every small rush is added to the line for good.' },
        scene: { entities: { stall: { prop: 'stall', at: [0, 0], label: 'counter' }, kettle: { prop: 'kettle', at: [-5.5, 0], label: 'kettle' }, ...Object.fromEntries([1, 2, 3, 4, 5, 6].map((i) => ['p' + i, { prop: 'person', at: [1.8 + i * 1.7, 0], c: ['accent', 'primary', 'good', 'wood', 'accent', 'primary'][i - 1] }])) }, links: { line: { from: 'p6', to: 'stall', style: 'dashed', heads: 'none' }, tea: { from: 'kettle', to: 'stall' } }, flows: { orders: { route: ['line'], kind: 'coin' }, cups: { route: ['tea'], kind: 'cup' } } }, metrics: { q: 0, load: 0, served: 0 } },
      { short: 'Two kettles', title: 'Spare capacity is what kills queues', tag: 'Fix', tone: 'good', set: { two: true }, body: ['With a second kettle, the same crowd keeps the counter busy half as much. Switch between one and two to compare.', 'The idle time looks wasteful. It is what absorbs the next rush.'],
        scene: { entities: { kettle2: { prop: 'kettle', at: [-2.5, 5], label: 'second kettle' } }, links: { tea2: { from: 'kettle2', to: 'stall' } }, flows: { cups2: { route: ['tea2'], kind: 'cup' } } } },
    ],
  });
})(window.Diorama);
