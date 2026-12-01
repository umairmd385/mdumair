'use strict';

// Animated, illustrative Kubernetes platform. It is a simulation: nothing here talks to real infrastructure.
(() => {
  const root = document.querySelector('#infra');
  if (!root) return;

  const NS = 'http://www.w3.org/2000/svg';
  const stage = root.querySelector('.infra-stage');
  const log = root.querySelector('#infra-log');
  const pauseButton = root.querySelector('#infra-pause');
  const scenarioButtons = [...root.querySelectorAll('[data-event]')];
  const readouts = {
    nodes: root.querySelector('[data-readout="nodes"]'),
    pods: root.querySelector('[data-readout="pods"]'),
    release: root.querySelector('[data-readout="release"]'),
  };
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const narrowQuery = window.matchMedia('(max-width: 620px)');
  const SLOTS = 6;

  // Each box is [x, y, width, height]. Two layouts keep labels readable on phones.
  const layouts = {
    compact: {
      view: [600, 548],
      cluster: [8, 88, 584, 452],
      clusterLabel: [578, 530],
      boxes: {
        users: [10, 14, 110, 52],
        nlb: [150, 14, 130, 52],
        git: [465, 14, 120, 52],
        gateway: [150, 112, 130, 52],
        argo: [460, 112, 130, 52],
        node0: [150, 188, 270, 78],
        node1: [150, 276, 270, 78],
        node2: [150, 364, 270, 78],
        kafka: [460, 200, 120, 56],
        keda: [460, 320, 120, 56],
        watchdog: [22, 460, 170, 56],
        observe: [210, 460, 370, 56],
      },
      links: {
        in1: 'M120 40 H150',
        in2: 'M215 66 V112',
        to0: 'M150 138 H128 V227 H150',
        to1: 'M150 138 H128 V315 H150',
        to2: 'M150 138 H128 V403 H150',
        produce: 'M420 227 H460',
        lag: 'M520 256 V320',
        scale: 'M460 348 C440 348 440 315 420 315',
        git: 'M525 66 V112',
        sync: 'M460 138 C390 138 285 150 285 188',
        heal: 'M100 460 V420 H150',
        metrics: 'M285 442 V460',
      },
    },
    narrow: {
      view: [360, 790],
      cluster: [6, 100, 348, 682],
      clusterLabel: [340, 124],
      boxes: {
        users: [14, 14, 92, 56],
        git: [254, 14, 92, 56],
        nlb: [128, 14, 104, 56],
        gateway: [22, 140, 136, 56],
        argo: [202, 140, 136, 56],
        node0: [44, 232, 272, 84],
        node1: [44, 330, 272, 84],
        node2: [44, 428, 272, 84],
        kafka: [22, 550, 136, 56],
        keda: [202, 550, 136, 56],
        watchdog: [22, 628, 316, 56],
        observe: [22, 706, 316, 56],
      },
      links: {
        in1: 'M106 42 H128',
        in2: 'M180 70 V104 C180 122 90 118 90 140',
        to0: 'M30 196 V274 H44',
        to1: 'M30 196 V372 H44',
        to2: 'M30 196 V470 H44',
        produce: 'M90 512 V550',
        lag: 'M158 578 H202',
        scale: 'M270 550 V512',
        git: 'M300 70 V140',
        sync: 'M270 196 V232',
        heal: 'M338 656 H346 V470 H316',
        metrics: 'M316 394 H351 V734 H338',
      },
    },
  };

  const labels = {
    users: ['Users', 'requests'],
    git: ['Git', 'desired state'],
    nlb: ['AWS NLB', 'entry point'],
    gateway: ['Istio', 'gateway, mTLS'],
    argo: ['Argo CD', 'GitOps sync'],
    kafka: ['Kafka', 'Strimzi'],
    keda: ['KEDA', 'event scaling'],
    watchdog: ['node-watchdog', 'CronJob'],
    observe: ['Prometheus, VictoriaMetrics, Grafana', 'metrics and alerts'],
  };
  const narrowLabels = { observe: ['VictoriaMetrics and Grafana', 'metrics and alerts'] };

  let state;
  let parts = {};
  let packets = [];
  let queue = [];
  let clock = 0;
  let last = 0;
  let frame = 0;
  let paused = reducedMotion.matches;
  let onScreen = true;
  let busy = false;
  let spawnAt = 0;
  let autoAt = 6000;
  let autoIndex = 0;

  function freshState() {
    return {
      version: 1,
      spike: false,
      nodes: [
        { status: 'ready', pods: ['v1', 'v1', 'v1'] },
        { status: 'ready', pods: ['v1', 'v1', 'v1'] },
        { status: 'off', pods: [] },
      ],
    };
  }

  function element(name, attributes = {}, parent) {
    const node = document.createElementNS(NS, name);
    Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, value));
    if (parent) parent.append(node);
    return node;
  }

  function text(content, x, y, className, parent) {
    const node = element('text', { x, y, class: className }, parent);
    node.textContent = content;
    return node;
  }

  function draw() {
    const narrow = narrowQuery.matches;
    const layout = layouts[narrow ? 'narrow' : 'compact'];
    const svg = element('svg', {
      viewBox: `0 0 ${layout.view[0]} ${layout.view[1]}`,
      class: narrow ? 'infra-svg is-narrow' : 'infra-svg',
      role: 'img',
      'aria-label': 'Diagram: users reach pods on Amazon EKS through a Network Load Balancer and an Istio gateway. '
        + 'Argo CD deploys from Git, KEDA scales on Kafka load, node-watchdog recovers failed nodes, '
        + 'and metrics flow to Grafana.',
    });
    parts = { boxes: {}, links: {}, nodes: [] };

    const [cx, cy, cw, ch] = layout.cluster;
    element('rect', { x: cx, y: cy, width: cw, height: ch, rx: 14, class: 'infra-cluster' }, svg);
    text('Amazon EKS cluster', ...layout.clusterLabel, 'infra-cluster-label', svg);

    const linkLayer = element('g', {}, svg);
    Object.entries(layout.links).forEach(([name, d]) => {
      parts.links[name] = element('path', { d, class: `infra-link link-${name}` }, linkLayer);
    });
    parts.packetLayer = element('g', {}, svg);

    Object.entries(layout.boxes).forEach(([name, [x, y, w, h]]) => {
      const group = element('g', { class: `infra-box box-${name}` }, svg);
      element('rect', { x, y, width: w, height: h, rx: 8 }, group);
      parts.boxes[name] = group;

      if (!name.startsWith('node')) {
        const [title, caption] = (narrow && narrowLabels[name]) || labels[name];
        text(title, x + w / 2, y + 24, 'infra-title', group);
        text(caption, x + w / 2, y + 43, 'infra-caption', group);
        return;
      }

      const index = Number(name.slice(4));
      const title = text('', x + 14, y + 24, 'infra-title is-start', group);
      const status = text('', x + w - 14, y + 24, 'infra-caption is-end', group);
      const slot = (w - 28 - (SLOTS - 1) * 6) / SLOTS;
      const pods = Array.from({ length: SLOTS }, (_, i) => element('rect', {
        x: x + 14 + i * (slot + 6), y: y + 40, width: slot, height: 28, rx: 4, class: 'infra-pod',
      }, group));
      parts.nodes[index] = { group, title, status, pods };
    });

    stage.replaceChildren(svg);
    packets = [];
    paint();
  }

  function paint() {
    let ready = 0;
    let readyNodes = 0;
    let totalNodes = 0;

    state.nodes.forEach((node, index) => {
      const view = parts.nodes[index];
      view.group.dataset.status = node.status;
      view.title.textContent = node.status === 'off' ? 'Spare capacity' : `Worker node ${index + 1}`;
      view.status.textContent = { ready: 'Ready', failed: 'NotReady', joining: 'Joining', off: 'Karpenter' }[node.status];
      view.pods.forEach((pod, i) => { pod.dataset.pod = node.pods[i] || 'empty'; });
      if (node.status !== 'off') totalNodes += 1;
      if (node.status === 'ready') {
        readyNodes += 1;
        ready += node.pods.filter((pod) => pod === 'v1' || pod === 'v2').length;
      }
      parts.links[`to${index}`].classList.toggle('is-down', node.status !== 'ready');
    });

    readouts.nodes.textContent = `${readyNodes} of ${totalNodes}`;
    readouts.pods.textContent = String(ready);
    readouts.release.textContent = `v${state.version}`;
  }

  function highlight(...names) {
    Object.entries(parts.boxes).forEach(([name, box]) => box.classList.toggle('is-active', names.includes(name)));
  }

  function send(link, kind = 'request', duration = 900, delay = 0) {
    if (reducedMotion.matches) return;
    const path = parts.links[link];
    const dot = element('circle', { r: kind === 'request' ? 3.5 : 4.5, class: `infra-packet is-${kind}`, opacity: 0 });
    parts.packetLayer.append(dot);
    packets.push({ dot, path, length: path.getTotalLength(), start: clock + delay, duration });
  }

  // One user request travels the whole traffic path to a healthy node.
  function request() {
    const healthy = state.nodes.map((node, i) => (node.status === 'ready' ? i : -1)).filter((i) => i >= 0);
    if (!healthy.length) return;
    const target = healthy[Math.floor(Math.random() * healthy.length)];
    send('in1', 'request', 380);
    send('in2', 'request', 450, 380);
    send(`to${target}`, 'request', 600, 830);
    if (Math.random() < (state.spike ? 0.6 : 0.2)) send('produce', 'event', 600, 1430);
    if (Math.random() < 0.15) send('metrics', 'metric', 700, 1430);
  }

  function say(message) {
    log.textContent = message;
  }

  const step = (after, message, change, boxes = []) => ({ after, message, change, boxes });

  const scenarios = {
    spike: () => [
      step(0, 'Traffic spikes. Messages start queueing in Kafka.', () => {
        state.spike = true;
        for (let i = 0; i < 6; i += 1) send('produce', 'event', 700, i * 180);
      }, ['users', 'kafka']),
      step(2200, 'KEDA sees the backlog and asks for more pods.', () => {
        send('lag', 'event', 700);
        send('scale', 'control', 900, 700);
        state.nodes[0].pods.push('starting', 'starting', 'starting');
        state.nodes[1].pods.push('starting', 'starting', 'starting');
      }, ['kafka', 'keda']),
      step(2600, 'Existing nodes are full, so Karpenter provisions a third node.', () => {
        state.nodes.slice(0, 2).forEach((node) => { node.pods = node.pods.map(() => `v${state.version}`); });
        state.nodes[2] = { status: 'joining', pods: [] };
      }, ['node2']),
      step(2400, 'The new node is ready and takes the extra pods.', () => {
        state.nodes[2] = { status: 'ready', pods: Array(4).fill(`v${state.version}`) };
      }, ['node2', 'observe']),
      step(3800, 'Load falls. Extra pods and the spare node are removed.', () => {
        state.spike = false;
        state.nodes[0].pods.length = 3;
        state.nodes[1].pods.length = 3;
        state.nodes[2] = { status: 'off', pods: [] };
      }, ['keda']),
    ],
    failure: () => [
      step(0, 'Worker node 2 stops responding and is marked NotReady.', () => {
        state.nodes[1].status = 'failed';
        state.nodes[1].pods = state.nodes[1].pods.map(() => 'failed');
        send('metrics', 'metric', 700);
      }, ['node1', 'observe']),
      step(2400, 'node-watchdog detects it and starts recovery. Traffic goes to healthy nodes.', () => {
        send('heal', 'control', 1100);
        state.nodes[2] = { status: 'joining', pods: [] };
      }, ['watchdog', 'node1']),
      step(2600, 'A replacement joins. Pods are rescheduled onto it.', () => {
        state.nodes[1] = { status: 'off', pods: [] };
        state.nodes[2] = { status: 'ready', pods: Array(3).fill('starting') };
      }, ['node2']),
      step(2200, 'node-watchdog cleans up orphaned VolumeAttachments. Service is healthy.', () => {
        state.nodes[2].pods = Array(3).fill(`v${state.version}`);
        send('heal', 'control', 1100);
      }, ['watchdog', 'node2']),
      step(3200, 'The platform settles back to two worker nodes.', () => {
        state.nodes[1] = { status: 'ready', pods: Array(3).fill(`v${state.version}`) };
        state.nodes[2] = { status: 'off', pods: [] };
      }),
    ],
    release: () => {
      const next = state.version + 1;
      // Colour alternates between the two pod styles; the readout keeps the real version number.
      const style = next % 2 ? 'v1' : 'v2';
      const steps = [
        step(0, `A change for v${next} is merged to Git.`, () => send('git', 'control', 1400), ['git']),
        step(1700, 'Argo CD detects the difference and starts syncing the Helm release.', () => {
          send('sync', 'control', 700);
        }, ['argo']),
      ];
      [0, 1].forEach((n) => [0, 1, 2].forEach((p) => {
        steps.push(step(500, `Rolling update: replacing pods on node ${n + 1}.`, () => {
          state.nodes[n].pods[p] = 'starting';
          send('sync', 'control', 400);
        }, ['argo', `node${n}`]));
        steps.push(step(500, null, () => { state.nodes[n].pods[p] = style; }, ['argo', `node${n}`]));
      }));
      steps.push(step(900, `v${next} is live. The cluster matches Git, with no full outage.`, () => {
        state.version = next;
      }, ['argo', 'observe']));
      return steps;
    },
  };

  // Pod styles follow the live version, so recovery and scaling never mix releases.
  function currentStyle() {
    return state.version % 2 ? 'v1' : 'v2';
  }

  function normalise() {
    state.nodes.forEach((node) => {
      node.pods = node.pods.map((pod) => (/^v\d+$/.test(pod) ? `v${((Number(pod.slice(1)) - 1) % 2) + 1}` : pod));
    });
  }

  function run(name, fromUser) {
    if (busy) return;
    busy = true;
    log.setAttribute('aria-live', fromUser ? 'polite' : 'off');
    scenarioButtons.forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.event === name));
      button.setAttribute('aria-disabled', 'true');
    });
    let at = clock;
    queue = scenarios[name]().map((item) => {
      at += item.after;
      return { ...item, at };
    });
    queue.push({
      at: at + 2200,
      change: () => {
        busy = false;
        autoAt = clock + 4000;
        scenarioButtons.forEach((button) => {
          button.setAttribute('aria-pressed', 'false');
          button.removeAttribute('aria-disabled');
        });
      },
      message: null,
      boxes: [],
    });
  }

  function tick(now) {
    const delta = Math.min(now - last, 80);
    last = now;
    clock += delta;

    while (queue.length && queue[0].at <= clock) {
      const item = queue.shift();
      item.change();
      normalise();
      if (item.message) say(item.message);
      highlight(...item.boxes);
      paint();
    }

    if (clock >= spawnAt) {
      request();
      spawnAt = clock + (state.spike ? 140 : 620);
    }

    if (!busy && clock >= autoAt && !reducedMotion.matches) {
      const order = ['release', 'spike', 'failure'];
      run(order[autoIndex % order.length], false);
      autoIndex += 1;
    }

    packets = packets.filter((packet) => {
      const progress = (clock - packet.start) / packet.duration;
      if (progress >= 1) {
        packet.dot.remove();
        return false;
      }
      if (progress >= 0) {
        const point = packet.path.getPointAtLength(progress * packet.length);
        packet.dot.setAttribute('cx', point.x);
        packet.dot.setAttribute('cy', point.y);
        packet.dot.setAttribute('opacity', 1);
      }
      return true;
    });

    frame = requestAnimationFrame(tick);
  }

  function sync() {
    const shouldRun = !paused && onScreen && !document.hidden;
    root.classList.toggle('is-paused', paused);
    pauseButton.textContent = paused ? 'Play' : 'Pause';
    if (shouldRun && !frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    } else if (!shouldRun && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  pauseButton.addEventListener('click', () => {
    paused = !paused;
    sync();
  });

  scenarioButtons.forEach((button) => {
    button.addEventListener('click', () => {
      // A click during the automatic tour takes over from it.
      if (busy) {
        queue = [];
        busy = false;
        state = { ...freshState(), version: state.version };
        state.nodes.slice(0, 2).forEach((node) => { node.pods = Array(3).fill(currentStyle()); });
      }
      paused = false;
      run(button.dataset.event, true);
      sync();
    });
  });

  document.addEventListener('visibilitychange', sync);
  narrowQuery.addEventListener('change', () => {
    draw();
    highlight();
  });
  reducedMotion.addEventListener('change', () => {
    paused = reducedMotion.matches;
    packets.forEach((packet) => packet.dot.remove());
    packets = [];
    sync();
  });

  state = freshState();
  if (reducedMotion.matches) say('Paused because your device prefers reduced motion. Choose an event or press Play.');
  draw();
  root.hidden = false;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    }, { threshold: 0.05 }).observe(root);
  }
  sync();
})();
