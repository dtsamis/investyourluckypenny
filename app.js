/**
 * AutomateYourFlow / InvestYourLuckyPenny
 * Client-side Constraint-Aware Intake & Response demo engine.
 *
 * NOTE: This mirrors the v1 3-constraint architecture (Time, Capital, Focus)
 * for interactive proof on static AWS Amplify hosting. During n8n migration,
 * set N8N_WEBHOOK_URL to connect live intake submissions directly to n8n.
 */

const N8N_WEBHOOK_URL = 'https://automateyourflow-intake.app.n8n.cloud/webhook/ayf-intake';

const PRESETS = {
  conflict: {
    userSignal: 'Time Constraint',
    rawNotes:
      'We feel behind on follow-ups, but the real issue is we have almost no budget right now and cannot afford paid tools or upfront build costs before we validate whether clients will pay.',
    aiSuggestion: 'Capital Constraint',
    aiConfidence: 0.91,
  },
  time: {
    userSignal: 'Time Constraint',
    rawNotes:
      'I spend 12 hours every week manually sorting enquiry emails, copying fields into spreadsheets, and writing repetitive replies. I cannot keep up with continuity.',
    aiSuggestion: 'Time Constraint',
    aiConfidence: 0.93,
  },
  capital: {
    userSignal: 'Capital Constraint',
    rawNotes:
      'I am bootstrapping with minimal cash runway and need to test demand without committing upfront capital or taking on monthly software overhead.',
    aiSuggestion: 'Capital Constraint',
    aiConfidence: 0.94,
  },
  focus: {
    userSignal: 'Focus Fragmentation',
    rawNotes:
      'I have four active side projects, three different offers, and too many competing priorities. Nothing ships because I keep switching context every day.',
    aiSuggestion: 'Focus Fragmentation',
    aiConfidence: 0.90,
  },
};

const EMAIL_OUTPUTS = {
  'Time Constraint':
    'The intake indicates that time availability and manual overhead are the primary constraints. Continuing to handle enquiries manually reduces continuity and increases decision fatigue as volume grows. Removing repetitive triage steps before adding new channels will stabilize daily execution. Approaches that automate structured intake and routing reduce involvement without sacrificing control. The next step is to map the repetitive intake sequence and isolate the steps that can run deterministically.',
  'Capital Constraint':
    'The intake indicates that capital availability is the primary constraint. Minimizing financial risk is essential, which requires avoiding upfront investment until validation occurs. Approaches that prioritize testing and iterating with minimal expenditure will be more effective in this context. Maintaining a focus on gradual commitment will help in evaluating potential outcomes without significant financial exposure. The next step is to develop a framework for testing ideas while preserving capital.',
  'Focus Fragmentation':
    'The intake indicates that focus fragmentation across competing priorities is the primary constraint. Running multiple initiatives in parallel dilutes execution and prevents any single system from reaching validation. Narrowing scope to one primary workflow establishes a clear execution sequence. Eliminating parallel workstreams allows bottleneck signals to be measured accurately. The next step is to select one core process and defer secondary initiatives until it is operational.',
};

const KEYWORDS = {
  'Capital Constraint': ['budget', 'capital', 'cost', 'afford', 'cash', 'runway', 'money', 'upfront', 'spend', 'investment', 'free'],
  'Time Constraint': ['hours', 'manual', 'time', 'repetitive', 'copying', 'behind', 'slow', 'continuity', 'overload'],
  'Focus Fragmentation': ['projects', 'priorities', 'competing', 'switching', 'focus', 'parallel', 'scattered', 'sequence', 'four'],
};

function runDeterministicRules(rawNotes) {
  const text = rawNotes.toLowerCase();
  const scores = {};
  const matched = {};

  for (const [constraint, words] of Object.entries(KEYWORDS)) {
    const hits = words.filter((w) => text.includes(w));
    scores[constraint] = hits.length;
    matched[constraint] = hits;
  }

  const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const [topConstraint, topScore] = ranked[0];

  if (topScore === 0) {
    return { constraint: 'Undetermined (Rule)', hits: [] };
  }
  return { constraint: topConstraint, hits: matched[topConstraint] };
}

function resolveFinalConstraint({ userSignal, ruleResult, aiConstraint, aiConfidence }) {
  // Final Constraint Resolver preserves conditional AI override when AI confidence is high
  // and written Notes (Raw) contradict the user's selected signal.
  if (ruleResult.constraint !== 'Undetermined (Rule)' && ruleResult.constraint === aiConstraint) {
    const overridden = userSignal !== ruleResult.constraint;
    return {
      final: ruleResult.constraint,
      reason: overridden
        ? `User signal (${userSignal}) overridden by Rule + AI consensus`
        : 'Rule Engine + AI Analysis consensus',
    };
  }

  if (aiConfidence >= 0.8) {
    return {
      final: aiConstraint,
      reason: `Conditional AI override applied (confidence ${aiConfidence.toFixed(2)} >= 0.80)`,
    };
  }

  return {
    final: ruleResult.constraint !== 'Undetermined (Rule)' ? ruleResult.constraint : userSignal,
    reason: 'Fallback to deterministic rule / user signal',
  };
}

function inferAiAnalysis(rawNotes, presetHint) {
  if (presetHint) {
    return { constraint: presetHint.aiSuggestion, confidence: presetHint.aiConfidence };
  }
  const rule = runDeterministicRules(rawNotes);
  if (rule.constraint !== 'Undetermined (Rule)') {
    return { constraint: rule.constraint, confidence: Math.min(0.95, 0.78 + rule.hits.length * 0.04) };
  }
  return { constraint: 'Focus Fragmentation', confidence: 0.72 };
}

function updateDemo(presetKey = null) {
  const userSignal = document.getElementById('demo-user-signal').value;
  const rawNotes = document.getElementById('demo-raw-notes').value;
  const preset = presetKey ? PRESETS[presetKey] : null;

  const ruleResult = runDeterministicRules(rawNotes);
  const ai = inferAiAnalysis(rawNotes, preset);
  const resolved = resolveFinalConstraint({
    userSignal,
    ruleResult,
    aiConstraint: ai.constraint,
    aiConfidence: ai.confidence,
  });

  document.getElementById('trace-user').textContent = `${userSignal} (secondary signal)`;
  document.getElementById('trace-rule').textContent = ruleResult.constraint;
  document.getElementById('trace-rule-meta').textContent =
    ruleResult.hits.length > 0 ? `Matched signals: ${ruleResult.hits.join(', ')}` : 'No explicit keyword match';
  document.getElementById('trace-ai').textContent = ai.constraint;
  document.getElementById('trace-ai-meta').textContent = `Confidence: ${ai.confidence.toFixed(2)}`;
  document.getElementById('trace-final').textContent = resolved.final;
  document.getElementById('trace-final-meta').textContent = resolved.reason;

  document.getElementById('email-constraint-badge').textContent = resolved.final;
  document.getElementById('demo-email-output').textContent =
    EMAIL_OUTPUTS[resolved.final] || EMAIL_OUTPUTS['Capital Constraint'];
}

function applyPreset(key) {
  const preset = PRESETS[key];
  if (!preset) return;

  document.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.preset === key);
  });

  document.getElementById('demo-user-signal').value = preset.userSignal;
  document.getElementById('demo-raw-notes').value = preset.rawNotes;
  updateDemo(key);
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => applyPreset(btn.dataset.preset));
  });

  document.getElementById('run-diagnostic-btn').addEventListener('click', () => {
    document.querySelectorAll('.preset-btn').forEach((btn) => btn.classList.remove('active'));
    updateDemo(null);
  });

  document.getElementById('intake-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('intake-email').value.trim();
    const blocker = document.getElementById('intake-blocker').value;
    const notes = document.getElementById('intake-notes').value.trim();
    const statusEl = document.getElementById('intake-status');

    if (N8N_WEBHOOK_URL) {
      statusEl.textContent = 'Submitting to intake endpoint...';
      try {
        const res = await fetch(N8N_WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, userConstraint: blocker, rawNotes: notes }),
        });
        statusEl.textContent = res.ok
          ? 'Intake recorded. Diagnostic response queued.'
          : 'Submission failed. Please email automateyourflow@gmail.com.';
      } catch {
        statusEl.textContent = 'Network error. Please email automateyourflow@gmail.com.';
      }
      return;
    }

    const subject = encodeURIComponent(`[AutomateYourFlow Intake] ${blocker}`);
    const body = encodeURIComponent(`Email: ${email}\nSelected Blocker: ${blocker}\n\nNotes (Raw):\n${notes}`);
    statusEl.textContent = 'Opening email client to deliver intake to automateyourflow@gmail.com.';
    window.location.href = `mailto:automateyourflow@gmail.com?subject=${subject}&body=${body}`;
  });

  applyPreset('conflict');
});
