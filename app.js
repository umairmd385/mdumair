'use strict';

const select = (selector) => document.querySelector(selector);
const selectAll = (selector) => [...document.querySelectorAll(selector)];
const themeButton = select('#theme');

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const background = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  select('meta[name="theme-color"]').content = background;
  themeButton.textContent = theme === 'arctic' ? 'Dark theme' : 'Light theme';
}

// The inline script in the page head has already chosen the saved or system theme.
applyTheme(document.documentElement.dataset.theme);
const motionAllowed = () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Cross-fades or moves the page between two states where the browser supports it.
function transition(update) {
  if (!document.startViewTransition || !motionAllowed()) {
    update();
    return;
  }
  // A quick second click skips the first animation; the update itself still happens.
  document.startViewTransition(update).ready.catch(() => {});
}

themeButton.addEventListener('click', () => {
  const theme = document.documentElement.dataset.theme === 'arctic' ? 'midnight' : 'arctic';
  transition(() => applyTheme(theme));
  try {
    localStorage.setItem('portfolio-theme', theme);
  } catch (error) {
    console.warn('Theme preference could not be saved to local storage.', error);
  }
});

const filterButtons = selectAll('[data-filter]');
const projectCards = selectAll('[data-kind]');
// A name per card lets the browser slide cards to their new positions when filtered.
projectCards.forEach((card, index) => { card.style.viewTransitionName = `project-${index}`; });

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    transition(() => {
      filterButtons.forEach((item) => {
        item.setAttribute('aria-pressed', String(item === button));
      });

      projectCards.forEach((card) => {
        card.hidden = button.dataset.filter !== 'all' && card.dataset.kind !== button.dataset.filter;
      });
    });
  });
});

const flows = {
  traffic: [
    ['Client', 'A client initiates a request.'],
    ['Network Load Balancer', 'The load balancer routes connections toward the cluster.'],
    ['Istio Gateway', 'The gateway applies the configured ingress routing policy.'],
    ['Kubernetes Service', 'The service selects a healthy backend endpoint.'],
    ['Pod', 'The application workload handles the request.'],
  ],
  delivery: [
    ['Git', 'Version-controlled configuration describes the desired release.'],
    ['CI Pipeline', 'The pipeline builds and validates the application artifact.'],
    ['Container Registry', 'The built image is stored for deployment.'],
    ['Argo CD', 'GitOps reconciliation applies the desired Kubernetes state.'],
    ['Amazon EKS', 'The cluster runs the updated workload.'],
  ],
  secrets: [
    ['Secret Provider', 'A configured provider supplies an updated secret.'],
    ['Docker Secret Operator', 'The operator detects and stages the secret change.'],
    ['Replacement Container', 'A replacement container starts with the updated secret.'],
    ['Health Check', 'Readiness is checked before traffic is switched over.'],
    ['Recovery Path', 'The previous container remains a recovery option during rotation.'],
  ],
};

const runButton = select('#run');
const scenarioSelect = select('#scenario');
const diagram = select('#diagram');
const explanation = select('#explain');
let simulationTimer;

function stopSimulation() {
  window.clearInterval(simulationTimer);
  simulationTimer = undefined;
  runButton.disabled = false;
  runButton.removeAttribute('aria-busy');
}

function highlightStage(index) {
  const stageButtons = selectAll('.stage');
  stageButtons.forEach((stage, stageIndex) => {
    const active = stageIndex === index;
    stage.classList.toggle('active', active);
    stage.setAttribute('aria-pressed', String(active));
  });

  explanation.textContent = flows[scenarioSelect.value][index][1];
}

function renderFlow() {
  stopSimulation();
  diagram.replaceChildren();

  flows[scenarioSelect.value].forEach(([name], index) => {
    if (index > 0) {
      const arrow = document.createElement('span');
      arrow.className = 'arrow';
      arrow.textContent = '→';
      arrow.setAttribute('aria-hidden', 'true');
      diagram.append(arrow);
    }

    const stage = document.createElement('button');
    stage.type = 'button';
    stage.className = 'stage';
    stage.textContent = name;
    stage.addEventListener('click', () => {
      stopSimulation();
      highlightStage(index);
    });
    diagram.append(stage);
  });

  highlightStage(0);
}

scenarioSelect.addEventListener('change', renderFlow);
runButton.addEventListener('click', () => {
  stopSimulation();
  let index = 0;
  highlightStage(index);
  runButton.disabled = true;
  runButton.setAttribute('aria-busy', 'true');

  simulationTimer = window.setInterval(() => {
    index += 1;
    if (index >= flows[scenarioSelect.value].length) {
      stopSimulation();
      return;
    }
    highlightStage(index);
  }, 850);
});
renderFlow();

const responses = {
  help: 'Commands: whoami, skills, projects, experience, availability, contact, clear',
  whoami: 'Md Umair — DevOps & Cloud Engineer with 4+ years of experience across AWS, Azure and Huawei Cloud.',
  skills: 'AWS, Azure, Huawei Cloud, Kubernetes, Terraform, GitOps, CI/CD, observability, Linux and cloud security.',
  projects: 'Docker Secret Operator | node-watchdog | Oasis production EKS platform | Libertum multi-tenant SaaS',
  experience: 'Antier Solutions — DevOps Engineer (May 2024–present). Arcis AI India — Junior Software Infrastructure Engineer (June 2022–January 2024).',
  availability: 'Preferred: India and the GCC. Open worldwide. Notice period: 30 days.',
  contact: 'Email: md.umair7335@gmail.com | LinkedIn: mdumair-devops | GitHub: umairmd385',
};
const output = select('#output');
const commandInput = select('#cmd');
const welcomeMessage = 'Welcome. Type help to explore.';

function runCommand(rawCommand) {
  const command = rawCommand.trim().toLowerCase();
  if (!command) return;

  if (command === 'clear') {
    output.textContent = welcomeMessage;
    commandInput.value = '';
    return;
  }

  const result = Object.hasOwn(responses, command)
    ? responses[command]
    : 'Unknown command. Type help to see the available commands.';
  const currentOutput = output.textContent === welcomeMessage ? '' : `${output.textContent}\n`;
  output.textContent = `${currentOutput}$ ${command}\n${result}`.slice(-5000);
  output.scrollTop = output.scrollHeight;
  commandInput.value = '';
}

select('#command').addEventListener('submit', (event) => {
  event.preventDefault();
  runCommand(commandInput.value);
});

selectAll('[data-command]').forEach((button) => {
  button.addEventListener('click', () => runCommand(button.dataset.command));
});

if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08 });

  selectAll('.project, .stats, .lab, .terminal').forEach((element) => {
    if (element.getBoundingClientRect().top > window.innerHeight) {
      element.classList.add('reveal');
      revealObserver.observe(element);
    }
  });
}

// Counts the headline results up once, the first time they come into view.
const statValues = selectAll('.stat strong');
if ('IntersectionObserver' in window && motionAllowed()) {
  const countObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(({ isIntersecting, target }) => {
      if (!isIntersecting) return;
      observer.unobserve(target);

      const numbers = [...target.childNodes].flatMap((node) => (node.nodeType === Node.TEXT_NODE ? [node] : []))
        .map((node) => ({ node, final: node.textContent }));
      const start = performance.now();

      const update = (now) => {
        const progress = Math.min(Math.max((now - start) / 1100, 0), 1);
        const eased = 1 - (1 - progress) ** 3;
        numbers.forEach(({ node, final }) => {
          node.textContent = final.replace(/\d+/g, (value) => String(Math.round(Number(value) * eased)));
        });
        if (progress < 1) requestAnimationFrame(update);
      };
      requestAnimationFrame(update);
    });
  }, { threshold: 0.6 });

  statValues.forEach((value) => countObserver.observe(value));
}

const copyButton = select('#copy-email');
const copyStatus = select('#copy-status');
copyButton.addEventListener('click', async () => {
  const address = select('.contact-email').textContent.trim();
  try {
    await navigator.clipboard.writeText(address);
    copyStatus.textContent = 'Email copied.';
  } catch (error) {
    copyStatus.textContent = `Copy did not work here. Select the address above: ${address}`;
  }
});

// Each project scene plays once when it scrolls into view; hovering replays it.
if ('IntersectionObserver' in window) {
  const sceneObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(({ isIntersecting, target }) => {
      if (!isIntersecting) return;
      target.classList.add('playing');
      observer.unobserve(target);
    });
  }, { threshold: 0.7 });
  selectAll('.scene').forEach((scene) => sceneObserver.observe(scene));
}
