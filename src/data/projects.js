/**
 * @typedef {Object} CaseStudyDetails
 * @property {string} role
 * @property {string} techStack
 * @property {string} platform
 * @property {string} problemLead
 * @property {string} problemTitle
 * @property {string} problemText
 * @property {string} solutionTitle
 * @property {string} solutionText
 * @property {Array<{title: string, text: string, image?: string, caption?: string}>} features
 * @property {Array<{title: string, text: string}>} [techHighlights]
 * @property {string[]} [pipeline]
 * @property {Array<{title: string, text: string}>} [deepIntegration]
 * @property {Array<{label: string, value: string}> | {accuracy?: string, cost?: string, scale?: string}} metrics
 * @property {string} [resultsNote]
 * @property {string} [designPhilosophy]
 * @property {string} [closingQuote]
 */

/**
 * @typedef {Object} Project
 * @property {number} id
 * @property {string} slug
 * @property {string} title
 * @property {string} [statusTag]
 * @property {string} date
 * @property {string} description
 * @property {string} image
 * @property {string} readMore
 * @property {string[]} technologies
 * @property {string} liveLink
 * @property {string} urlBar
 * @property {string} tabTag
 * @property {string} caseStudy
 * @property {CaseStudyDetails} caseStudyDetails
 */

/** @type {Project[]} */
export const projectsData = [
  {
    id: 9,
    sport: 'basketball',
    slug: 'basketball-match-analysis',
    title: 'Basketball Match Analysis',
    date: '2026',
    description: 'Who has the ball, and where is everyone else? This video pipeline follows players across the court, estimates changes of possession and draws a tactical map alongside the game.',
    image: '/assets/optimized/basketball-match-analysis.jpg',
    technologies: ['Python', 'YOLO', 'ByteTrack', 'FashionCLIP', 'OpenCV'],
    liveLink: 'https://github.com/Atharav001/YOLO-BasketBall-Analysis',
    tabTag: 'Sports computer vision',
    caseStudyDetails: {
      role: 'Computer vision · pipeline adaptation',
      platform: 'Python CLI and Docker',
      problemTitle: 'Did the ball change hands or just disappear?',
      problemText: '<p>Imagine two players crossing under the basket. The ball disappears behind a shoulder and reappears beside another jersey. Counting every change in the nearest player would turn a brief obstruction into a pass.</p><p>The broadcast camera moves, so a player can cross the image without moving much on the court.</p><p>Even a reliable player track needs a team label before a possession change can be classified.</p>',
      problemLead: 'The sample configuration expects white and dark blue jerseys. A new matchup needs different prompts, fresh cached results and a check of the court projection.',
      solutionTitle: 'Follow the player before counting the pass',
      solutionText: 'I worked from Abdullah Tarek’s basketball analysis project. The pipeline keeps separate records of player identity, team assignment and ball location. It waits for sustained possession before comparing the current holder with the previous one.',
      designPhilosophy: 'A pass count is only as trustworthy as the two possession decisions behind it.',
      technicalText: 'The original frame and the overhead map answer different questions. The video shows what the detector saw. The map puts player movement into court coordinates.',
      pipeline: [
        'Decode the clip with OpenCV. Run separate YOLO models for players, the ball and court landmarks in batches of 20 frames.',
        'Use ByteTrack to maintain player IDs. Classify jersey crops with FashionCLIP and associate the team with each ID.',
        'Filter implausible ball jumps and fill gaps between boxes. Look for a player who consistently contains the ball or stays close to it.',
        'Compare successive known holders. A switch within a team counts as a pass. A switch across teams counts as a possible interception.',
        'Project the bottom center of each player box onto the court, then draw the map, possession totals and movement estimates on the video.',
      ],
      features: [
        { title: 'An 11-frame possession rule', text: 'The detector uses a 50-pixel proximity threshold and an 11-frame hold. This filters momentary overlaps but can miss a fast exchange. A camera zoom also changes how much court those 50 pixels cover.' },
        { title: 'When the map goes blank', text: 'The overhead view needs at least four valid landmark pairs to estimate the perspective transform. Frames with fewer pairs have no tactical positions. Even with four pairs, a poor fit can make a stationary player appear to move.' },
        { title: 'Why control can add up to less than 100%', text: 'Each team’s control time uses every elapsed frame as its denominator. A frame without a known holder contributes to neither team. The gap gives the viewer a reason to inspect the footage.' },
        { title: 'Replaying a clip safely', text: 'The pipeline caches intermediate detections by stage. Two clips with the same frame count can reuse the wrong results, so each clip needs its own cache directory. Changes to model weights or jersey prompts need a fresh run too.' },
      ],
      resultsNote: 'The pipeline produces an annotated AVI with tracks, estimated passes and interceptions, and a tactical inset. The repository includes three sample clips but no labelled benchmark for event accuracy.',
      metrics: [{ label: 'Detector models', value: '3' }, { label: 'Possession threshold', value: '11 frames' }, { label: 'Minimum landmark pairs', value: '4' }],
      closingQuote: 'The speed calculation assumes 30 fps, the export uses 24 fps and the distance calculation applies a fixed 0.4 multiplier. I would calibrate against court markings and source timestamps before comparing athletes.',
    },
  },
  {
    id: 10,
    sport: 'tennis',
    slug: 'tennis-player-analysis',
    title: 'Tennis Player Analysis',
    date: '2026',
    description: 'I compared two runs of the same rally to see how often the detector actually saw the ball. The replay distinguishes direct detections from estimated positions and shows how each player moved between shots.',
    image: '/assets/optimized/tennis-player-analysis.jpg',
    technologies: ['Python', 'YOLO', 'PyTorch', 'OpenCV', 'Pandas'],
    liveLink: 'https://github.com/Atharav001/Tennis-player-analysis',
    videoLink: 'https://github.com/Atharav001/Tennis-player-analysis/blob/main/output_videos/fresh-detections.mp4',
    tabTag: 'Rally tracking',
    caseStudyDetails: {
      role: 'Computer vision · tracking and evaluation',
      platform: 'Python video pipeline',
      problemTitle: 'How much of the rally did the detector see?',
      problemText: '<p>A smooth ball path can hide a long stretch of missing detections. That matters most at contact, where a few missing frames can change who appears to have hit the ball and how fast it travelled.</p><p>The same video also contains people outside the rally. The analysis has to keep the two players on court associated with consistent IDs.</p>',
      problemLead: 'The comparison covers one 214-frame clip at 1920 × 1080 and 30 fps. There are no independent contact labels or radar readings for this experiment.',
      solutionTitle: 'Keep the source of each position visible',
      solutionText: 'I ran the clip once with the bundled detection cache and again with both detectors recomputed. The annotated replay uses yellow boxes for observed positions and orange boxes for estimates, so I could inspect the evidence behind each candidate hit.',
      designPhilosophy: 'A continuous line is useful for watching the rally. A record of the gaps is what makes it useful for evaluating the tracker.',
      technicalText: 'The pipeline maps player and ball positions onto a miniature court. It uses elapsed video time and projected displacement to estimate movement and shot speeds.',
      pipeline: [
        'Read video dimensions, frame count and frame rate. Check video and model fingerprints before using cached detections.',
        'Track people and the ball separately with YOLO. Select the two players across the clip and assign stable IDs.',
        'Estimate court landmarks with a neural network and project the tracks into a common court view.',
        'Fill missing ball positions while retaining a per-frame flag for direct observations. Check the ball trajectory for potential hits.',
        'Measure the time between successive candidate hits and render the replay with the mini court, shot counts and speed estimates.',
      ],
      features: [
        { title: 'Two more frames with direct evidence', text: 'The cached run saw the ball in 94 frames. Fresh inference retained all 94 and added frames 90 and 95. Across the shared frames, the median shift in ball center was 0.08 pixels and the largest was 0.36 pixels.' },
        { title: 'Frame 95 changed the interpretation', text: 'Both runs flagged frames 11, 58, 95, 131 and 182. The fresh run supplied a direct detection at frame 95, bringing the number of candidates with an observed ball from two to three.' },
        { title: 'Two contacts still need review', text: 'Frames 58 and 131 fall inside gaps of four and seven frames respectively. Interpolation provides a plausible position for the overlay. It cannot establish the precise moment the strings touched the ball.' },
        { title: 'Reproduce the comparison', text: 'Run python3 main.py --output output_videos/cached.avi from the repository root. Repeat with python3 main.py --no-cache --output output_videos/fresh.avi to recompute the player and ball detections.' },
      ],
      resultsNote: 'Fresh inference detected the ball in 96 of 214 frames (44.9%). The other 118 positions were estimates. Both runs proposed the same five hit frames. Agreement between runs measures consistency, not hit accuracy.',
      metrics: [{ label: 'Direct detections', value: '96 / 214' }, { label: 'Estimated positions', value: '118' }, { label: 'Candidates with direct evidence', value: '3 / 5' }],
      closingQuote: 'I would label contact frames by hand across several rallies and compare timing errors before using the speed estimates to assess a player.',
    },
  },
  {
    id: 6,
    slug: 'debiased-multimodal-pipeline',
    title: 'Two-Step De-Biased Multi-Modal Pipeline',
    date: 'June 2026',
    description: 'Damage-claim review for cars, laptops and packages that looks at the photos before it reads the claim. Claim-status accuracy rose from 30% to 65% on the labelled set; severity stayed at 20%, so a human still decides.',
    image: '/assets/optimized/damage_claim_mockup.jpg',
    readMore: '#',
    technologies: ['Python', 'Gemini Flash Lite', 'OpenAI SDK', 'Pandas', 'Token-bucket limiter', 'Thread pool'],
    liveLink: 'https://github.com/Atharav001/Two-Step-Debiased-MultiModal-Pipeline',
    urlBar: 'github.com/Atharav001/Two-Step-Debiased-MultiModal-Pipeline',
    tabTag: 'Vision-language claim review',
    caseStudy: '#',
    caseStudyDetails: {
      role: 'Solo developer · HackerRank Orchestrate',
      techStack: 'Python 3.10+, Google Gemini Flash Lite (through the OpenAI SDK), Pandas, ThreadPoolExecutor, token-bucket rate limiter, JSON cache',
      platform: 'Batch CLI pipeline',
      problemLead: 'When one model sees the photos and the claimant’s story together, the story can steer what it says it sees, and text in the claim can act as a prompt injection.',
      problemTitle: 'One prompt mixes seeing with judging',
      problemText: '<p>A claim arrives as photos, a written account, the conversation so far and the user’s claim history. Sending all of it to a vision-language model in one call invites anchoring: the model “finds” the damage the text describes.</p><p>The photos are also often blurry, cropped or of different objects, and a single call has no clean place to stop and say the evidence is not good enough.</p><p>The goal was a verdict for each claim (status, issue type, object part, severity) with an evidence trail a reviewer can check.</p>',
      solutionTitle: 'Blind perception first, adjudication second',
      solutionText: '<p>Step one is blind: the vision model receives only the images and a neutral prompt, and writes a structured report of what is visible. A quality gate then checks that report; if the images are missing, blurry or cropped, the claim returns not_enough_information and step two never runs. Step two is a text-only adjudicator that compares the visual facts with the claim, the conversation, the user’s history and the evidence rules.</p>',
      features: [
        {
          title: 'The claim text never reaches the vision step',
          text: 'The perception model records damage, object type and image quality before any claim text exists in its context. The adjudicator works from that report, so the narrative enters the pipeline only after the visual facts are fixed.',
          image: '/assets/optimized/damage_claim_architecture.jpg',
          caption: 'Pipeline from the repository: blind perception, smart gate, adjudication, post-processing, CSV output.'
        },
        {
          title: 'A gate that refuses to guess',
          text: 'Blurry, missing or cropped evidence short-circuits to not_enough_information. A cross-image check flags claims whose photos show different objects of the same type, and the perception prompt is told to ignore reflections, dust and minor marks.'
        },
        {
          title: 'Built to survive a free-tier quota',
          text: 'A thread-safe token bucket holds calls at 12 per minute, under Gemini’s 15 RPM limit, with five-step exponential backoff and a persistent cache so an interrupted batch resumes without repeating work. The full 44-claim run took about eight minutes with zero API errors.'
        },
        {
          title: 'Output that always fits the schema',
          text: 'Model replies go through a three-level JSON fallback and a retry with explicit instructions; validate_output() then forces every field into its allowed values before the 14-column verdict CSV is written.'
        }
      ],
      technicalText: 'Evaluated on 20 labelled claims against a single-pass baseline: claim status 30% → 65%, object part 35% → 85%, valid image 50% → 85%, issue type 20% → 55%, severity 10% → 20%.',
      pipeline: [
        'Load claims, conversations, history and image paths from CSV',
        'Blind perception: images only → structured visual-facts report',
        'Smart gate: unusable evidence returns not_enough_information',
        'Adjudication: facts + claim + history + evidence rules → verdict',
        'validate_output() normalises fields; write the 14-column CSV'
      ],
      metrics: [
        { label: 'Claim-status accuracy (baseline 30%)', value: '65%' },
        { label: 'Object-part accuracy (baseline 35%)', value: '85%' },
        { label: 'Severity accuracy: needs human review', value: '20%' },
      ],
      resultsNote: 'Measured on the 20 labelled sample claims. Large gains on status, part and image validity; severity is still weak, so this is a tool for assisted review, not automatic decisions.',
      designPhilosophy: 'Where information enters a pipeline matters as much as which model you use. Keeping the claim away from the perception step made the evidence trail inspectable, and the 20% severity score showed exactly where a human reviewer is still needed.',
    }
  },
  {
    id: 7,
    slug: 'hybrid-multimodal-whatsapp-router',
    title: 'WhatsApp Message Router',
    date: 'August 2026',
    description: 'Decides whether each WhatsApp message should notify, go to a digest, or be muted, using OCR, voice transcription, user history and a safety gate that runs after the model. 30 of 30 actions correct on the labelled sample.',
    image: '/assets/optimized/omniroute_ai_mockup.jpg',
    readMore: '#',
    technologies: ['Python', 'GPT-5.4 mini', 'faster-whisper', 'Vision OCR', 'Pandas', 'RapidFuzz', 'Pytest'],
    liveLink: 'https://github.com/Atharav001/whatsapp-message-notification-router',
    urlBar: 'github.com/Atharav001/whatsapp-message-notification-router',
    tabTag: 'Hybrid AI message routing',
    caseStudy: '#',
    caseStudyDetails: {
      role: 'Solo developer · HackerRank Orchestrate',
      techStack: 'Python, pandas, OpenAI GPT-5.4 mini / nano (forced tool use), faster-whisper ASR, vision OCR, RapidFuzz, pytest. 18 modules, about 4,300 lines',
      platform: 'Batch routing pipeline',
      problemLead: 'Every WhatsApp message interrupts with the same weight, so urgent updates get buried under promos while scams and chain forwards still buzz the phone.',
      problemTitle: 'Importance depends on who, what and for whom',
      problemText: '<p>The same promo can matter to one user and be noise to another. Urgency depends on the sender, the group, quiet hours, opt-outs and what the user has engaged with before.</p><p>Messages arrive as text, screenshots and voice notes, so routing needs OCR and speech-to-text before any decision.</p><p>Scams and prompt-injection attempts must be muted every time, even if a model is persuaded otherwise.</p>',
      solutionTitle: 'Python for facts, the model for judgment, safety last',
      solutionText: '<p>Media is converted to text first (OCR for images, faster-whisper for voice), then deterministic signals, cached user profiles and the top-5 similar past messages are attached. Clear-cut cases such as strong scams, injection attempts, chain spam, opt-out promos and direct mentions are decided by rules without an API call. Only ambiguous messages reach one structured GPT-5.4 mini call, and a deterministic safety gate runs after it, so no model output can unmute a scam.</p>',
      features: [
        {
          title: 'Every modality becomes the same text',
          text: 'Screenshots go through vision OCR and voice notes through faster-whisper. Results are cached per media_id, so the 33 media files in the batch are processed once and then flow through the same pipeline as plain text.',
          image: '/assets/optimized/omniroute_ai_architecture.jpg',
          caption: 'Six stages from media extraction to the post-model safety gate.'
        },
        {
          title: 'Seven named severity tables',
          text: 'SCAM_STRONG, SCAM_MEDIUM, INJECTION, CHAIN, PROMO, URGENT and CALM each have explicit escalation rules. Marketing urgency is classed as promotion, not scam, unless it comes with a link, impersonation or risk signal.'
        },
        {
          title: 'The model can only cite what was retrieved',
          text: 'The LLM answers through a forced tool call with a fixed schema. Evidence IDs it returns are checked against the retrieved history and anything ungrounded is stripped; all evidence IDs in the 110-message batch were valid.'
        },
        {
          title: 'Personalisation is tested, not assumed',
          text: 'A pytest suite sends the same text for different users and expects different actions (3 of 3 pass). A regression floor fails the build below 85% action accuracy, and check.py validates the submission format.'
        }
      ],
      technicalText: 'On the 30 labelled messages, rules alone reached 96.7% action accuracy; adding GPT-5.4 mini for ambiguous rows reached 100%. Across the 110-message batch the safety gate overrode 49 rows with zero violations.',
      pipeline: [
        'Stage 0 · OCR and speech-to-text turn media into effective_text',
        'Stage 1–2 · Keyword severity, trust tier, quiet hours, cached profile',
        'Stage 3 · Retrieve the top-5 similar past messages as evidence',
        'Stage 3.5 · Decide clear-cut rows with rules, no model call',
        'Stage 4–5 · Structured model call, then the deterministic safety gate'
      ],
      metrics: [
        { label: 'Action accuracy on 30 labelled messages', value: '100%' },
        { label: 'Message-type accuracy (rules only: 80%)', value: '86.7%' },
        { label: 'Safety-gate violations across 49 overrides', value: '0' },
      ],
      resultsNote: 'Sample-set labels came from the challenge organisers. The full batch was 87 text, 15 image and 8 voice messages; mean confidence was 0.86.',
      designPhilosophy: 'Safety that lives inside a prompt can be argued with. Putting the hard rules after the model, in plain Python, made the scam behaviour provable and kept every decision traceable to a stage.',
    }
  },
  {
    id: 2,
    slug: 'ai-support-triage',
    title: 'AI Support Triage Agent',
    date: 'May 2026',
    description: 'A terminal RAG agent that classifies support tickets for HackerRank, Claude and Visa, escalates fraud, legal and security cases, and drafts replies grounded only in a local help-centre corpus.',
    image: '/assets/optimized/ai_support_triage_card_v2.jpg',
    readMore: '#',
    technologies: ['Python', 'FAISS', 'sentence-transformers', 'OpenAI API', 'RAG', 'Thread pool'],
    liveLink: 'https://github.com/Atharav001/AI-Support-Triage-Agent',
    urlBar: 'github.com/Atharav001/AI-Support-Triage-Agent',
    tabTag: 'Grounded support automation',
    caseStudy: '#',
    caseStudyDetails: {
      role: 'Solo developer · HackerRank Orchestrate',
      techStack: 'Python, FAISS, sentence-transformers (all-MiniLM-L6-v2, run locally), OpenAI API, pandas, NumPy, thread pools',
      platform: 'Terminal batch agent',
      problemLead: 'A support model that answers from general knowledge will invent policies. Tickets about fraud, legal disputes or security should not get a confident AI answer at all.',
      problemTitle: 'Answer from the docs, or escalate',
      problemText: '<p>Tickets span three unrelated products (HackerRank, Claude and Visa), each with its own help centre and policies.</p><p>Each one needs a request type, a product area, and either a grounded reply or an escalation.</p><p>Runs have to be reproducible: the same tickets should produce the same predictions file.</p>',
      solutionTitle: 'Classify and screen first, retrieve second, generate last',
      solutionText: '<p>A hybrid keyword and LLM classifier assigns the request type (product issue, feature request, bug or invalid) and the product area, and sweeps for high-risk topics before retrieval; those tickets are escalated, not answered. Safe tickets query a FAISS index built locally from the help-centre corpus with all-MiniLM-L6-v2 embeddings, and the model writes a reply plus a short justification using only the retrieved passages.</p>',
      features: [
        {
          title: 'Escalation runs before retrieval',
          text: 'The classifier screens ticket text for fraud, legal and security issues first, so the agent never drafts a confident answer to a case that needs a person.',
        },
        {
          title: 'Grounded in a local corpus only',
          text: 'Help-centre exports for HackerRank, Claude and Visa are chunked and embedded on the machine. Web access is disabled and the prompt only allows facts from retrieved context, which keeps policy answers inside the official docs.'
        },
        {
          title: 'Reproducible by design',
          text: 'Seeds and conservative temperature settings live in one config module, so repeat runs over the same tickets give consistent predictions for evaluation.'
        },
        {
          title: 'Concurrent batch processing',
          text: 'Tickets are processed in parallel thread pools and written in order to support_tickets/output.csv, the format the hackathon grader expects.'
        }
      ],
      technicalText: 'Five modules: main.py orchestrates the batch, classifier.py routes and escalates, retriever.py owns the FAISS index, agent.py builds grounded prompts, config.py holds seeds and settings.',
      pipeline: [
        'Read support_tickets.csv',
        'Classify request type and product area; escalate risky tickets',
        'Retrieve matching passages from the local FAISS index',
        'Generate a grounded reply and justification from those passages',
        'Write predictions to output.csv in the original order'
      ],
      metrics: [
        { label: 'Product help centres in the corpus', value: '3' },
        { label: 'Request types classified', value: '4' },
        { label: 'Embeddings computed locally', value: '100%' },
      ],
      resultsNote: 'Built for HackerRank Orchestrate (May 2026), where it received a Certificate of Excellence. The repository publishes the method and outputs rather than an accuracy score.',
      designPhilosophy: 'Knowing when not to answer is part of the product. Putting the escalation check ahead of retrieval made the safest behaviour the default one.',
    }
  },
  {
    id: 3,
    slug: 'deep-research',
    title: 'Agentic Deep Research System',
    date: '2026',
    description: 'A local research agent that plans sub-questions, runs hybrid BM25 + dense search over 374 arXiv papers, reflects until it has enough evidence, and drops any sentence citing a paper it did not retrieve.',
    image: '/assets/optimized/deep_research_card_v2.jpg',
    readMore: '#',
    technologies: ['Python', 'Agentic RAG', 'Ollama · Gemma 3', 'FAISS', 'BM25', 'Pydantic'],
    liveLink: 'https://github.com/Atharav001/RAG-Agentic-Deep-Research',
    urlBar: 'github.com/Atharav001/RAG-Agentic-Deep-Research',
    tabTag: 'Agentic RAG research',
    caseStudy: '#',
    caseStudyDetails: {
      role: 'Solo developer',
      techStack: 'Python 3.11+, Ollama (gemma3:4b, local), FAISS, BM25, cross-encoder reranker, Pydantic v2, ThreadPoolExecutor',
      platform: 'Local command-line agent',
      problemLead: 'Single-pass RAG misses evidence on questions that span several papers, and invented citations are the most damaging error a research assistant can make.',
      problemTitle: 'Multi-paper questions need a loop, not one lookup',
      problemText: '<p>Factoid, comparative and survey questions over recent arXiv work need evidence from several papers, not one top-k retrieval.</p><p>Plain chunking strips a passage of the paper it came from, which hurts retrieval on academic text.</p><p>Everything had to run locally with no paid API, and the output had to match a strict JSONL grading schema.</p>',
      solutionTitle: 'Plan, retrieve, reflect, then verify every citation',
      solutionText: '<p>A planner splits the question into 2–5 sub-questions. Each one runs hybrid search (BM25 and FAISS dense, fused with Reciprocal Rank Fusion, k = 60) and a cross-encoder reranks the results. A compressor keeps only the relevant sentences, and a reflector decides whether the evidence is sufficient or the queries need refining. The synthesiser writes a cited answer, and a verifier drops any sentence that cites a paper outside the retrieved set.</p>',
      features: [
        {
          title: 'Chunks that remember their paper',
          text: 'Each 512-word chunk is embedded with its paper title and abstract prepended, so a passage still carries its origin. The corpus is 374 papers (cs.CL, cs.AI, cs.LG, 2024–2026), filtered from about 4,200 candidates into 13,656 chunks.'
        },
        {
          title: 'Hybrid retrieval with rank fusion',
          text: 'Lexical BM25 and dense FAISS rankings are fused with RRF, which combines rankers without calibrating their scores, then reranked by a cross-encoder for precision.'
        },
        {
          title: 'Citations are checked at the boundary',
          text: 'Pydantic v2 models type the agent state and the output; arXiv IDs must match YYMM.NNNNN. Sentences that cite a paper the agent never retrieved are removed rather than left with the brackets stripped.'
        },
        {
          title: 'An ablation study behind every component',
          text: 'Planner, reranker, reflector, compressor, hybrid search and verifier can each be switched off. The 30 questions ran across 7 configurations, judged by an LLM for accuracy and faithfulness; the full stack scored highest. Running four LLM calls in parallel cut total run time by over 70%.',
          image: '/assets/optimized/deep_research_ablation.jpg',
          caption: 'Ablation chart from the repository: LLM-judge accuracy and faithfulness for each configuration.'
        }
      ],
      technicalText: 'Ten factoid, ten comparative and ten survey questions, each answered as {"id", "answer", "cited_papers"} JSONL. The answer length limit changes with the question type.',
      pipeline: [
        'Planner decomposes the question into 2–5 sub-questions',
        'Hybrid BM25 + FAISS search, fused with RRF (k = 60)',
        'Cross-encoder reranks; compressor keeps relevant sentences',
        'Reflector loops with refined queries until evidence is sufficient',
        'Synthesiser writes a cited answer; verifier drops unsupported claims'
      ],
      metrics: [
        { label: 'arXiv papers, filtered from ~4,200', value: '374' },
        { label: 'Context-enriched chunks indexed', value: '13,656' },
        { label: 'Ablation configurations × 30 questions', value: '7' },
      ],
      resultsNote: 'The full agent scored highest on LLM-judge accuracy and faithfulness; removing any component lowered both. Inference ran entirely on local Gemma 3 4B through Ollama.',
      designPhilosophy: 'An ablation study turns “this feels better” into evidence. Being able to switch each component off showed what the planner, reflector and verifier were each worth.',
    }
  },
  {
    id: 1,
    slug: 'scrollers-dashboard',
    title: 'Scroller\'s Dashboard',
    statusTag: 'In progress',
    date: 'February 2025 - March 2025',
    description: 'An Android wellness app that counts every Reel and Short you swipe past, and at your limit shows your own to-dos and habits on top of the feed.',
    image: '/assets/optimized/scrollers_dashboard_mockup.jpg',
    cardImage: '/assets/optimized/scrollers_banner_v2.jpg', // shaped for the More projects card
    readMore: '#',
    technologies: ['Kotlin', 'Native Android', 'AccessibilityService', 'Room DB', 'BiometricPrompt'],
    liveLink: 'https://github.com/Atharav001/shortform-usage-sentinel',
    urlBar: 'github.com/Atharav001/shortform-usage-sentinel',
    tabTag: 'Digital wellbeing app',
    caseStudy: '#',
    caseStudyDetails: {
      role: 'Solo Android developer',
      techStack: 'Kotlin, AccessibilityService, UsageStatsManager, TYPE_APPLICATION_OVERLAY, Room (SQLite), BiometricPrompt',
      platform: 'Android 6.0+',
      problemLead: 'Screen-time tools report minutes. They do not tell you that a “quick break” was 80 Reels, and that count is the signal that actually changes behaviour.',
      problemTitle: 'Minutes do not show how deep you went',
      problemText: '<p>Reels and Shorts are built for frictionless, continuous swiping, so time on the app hides how much content was consumed.</p><p>Hard app blockers get switched off; a pause that asks a question is more likely to be respected.</p><p>Usage data is personal, so none of it should leave the phone.</p>',
      solutionTitle: 'Count every swipe, then interrupt with your own goals',
      solutionText: '<p>An AccessibilityService listens to UI events inside Instagram and YouTube, and per-app trackers count a swipe only when a new video loads. At the user’s limit an overlay appears over the feed showing their to-do list and daily habits, with two choices: quit and take a break, or keep scrolling on purpose.</p>',
      features: [
        {
          title: 'Counts videos, not minutes',
          text: 'InstagramTracker and YouTubeTracker read screen height and touch events to validate each swipe. A periodic sync with UsageStatsManager keeps screen time in line with Android’s own records.',
          image: '/assets/optimized/scrollers_dashboard_main.jpg',
          caption: 'Home: live scroll counts, streak and 3-day trend indicators.'
        },
        {
          title: 'An interrupt you cannot miss, but can overrule',
          text: 'At the limit (say, 50 Reels) a system overlay is drawn on top of the app. It asks rather than blocks: leave, or continue as a deliberate choice.',
          image: '/assets/optimized/scrollers_dashboard_alert.jpg',
          caption: 'The intervention overlay during a Reels session.'
        },
        {
          title: 'Goals in the moment they matter',
          text: 'To-dos can reset daily or stay until done, and habits reset every 24 hours. Anything added from inside the overlay is waiting on the dashboard afterwards.',
          image: '/assets/optimized/scrollers_dashboard_goals.jpg',
          caption: 'Goals and habits, editable from the overlay or the app.'
        },
        {
          title: 'Private by architecture',
          text: 'Scroll events, tasks and analytics live in a local Room database with no accounts or cloud sync. History screens can be locked behind fingerprint or face unlock, and tracking only wakes when a target app is open.',
          image: '/assets/optimized/scrollers_dashboard_analytics.jpg',
          caption: 'History and 3-day averages, behind biometric lock.'
        }
      ],
      technicalText: 'Swipe → AccessibilityService event → tracker validates the gesture → local count → UsageStatsManager sync.',
      pipeline: [
        'User swipes in Reels or Shorts',
        'AccessibilityService receives the UI event',
        'App-specific tracker validates a real video change',
        'Count is stored locally in Room',
        'At the limit, the goal overlay appears over the feed'
      ],
      metrics: [
        { label: 'Data stored on the device', value: '100%' },
        { label: 'Short-video feeds tracked', value: '2' },
        { label: 'Cloud servers or accounts', value: '0' },
      ],
      resultsNote: 'Still in progress. The current build tracks Instagram Reels and YouTube Shorts with streaks, 3-day trends and biometric-locked history.',
      designPhilosophy: 'Friction can be a feature. A short pause that shows your own goals respects the user more than a lockout, and it is harder to dismiss without thinking.',
    }
  },
  {
    id: 4,
    slug: 'portfolio-v3',
    title: 'Portfolio 3.0 - Immersive Developer Experience',
    date: 'May 2026',
    description: 'A responsive developer portfolio with a WebGL backdrop, focused project case studies, and an assistant for exploring the work.',
    image: '/assets/optimized/portfolio_v2.jpg',
    readMore: '#',
    technologies: ['React', 'Framer Motion', 'Three.js WebGL', 'Vanilla CSS', 'Lenis Scroll', 'Vite'],
    liveLink: 'https://github.com/Atharav001/portfolio-3.0',
    urlBar: 'github.com/Atharav001/portfolio-3.0',
    tabTag: 'Creative Development + Web App',
    caseStudy: '#',
    caseStudyDetails: {
      role: 'Design and frontend engineering',
      techStack: 'React 19, Vite, Framer Motion, Lenis, WebGL, Vanilla CSS',
      platform: 'Responsive web',
      problemLead: 'A portfolio has to make the work easy to understand while showing enough craft to be memorable. This project explores motion, responsive layout, and an interactive assistant without losing a clear path to the projects and contact details.',
      problemTitle: 'Show the work clearly without making interaction the obstacle',
      problemText: '<p>Project depth matters to technical reviewers, but a first visit is usually a quick scan. The challenge was to give the site a distinctive visual identity while keeping navigation, project evidence, and contact information easy to find.</p>',
      solutionTitle: 'One visual system, several levels of detail',
      solutionText: '<p>The homepage uses a concise introduction and selected projects. Each project can expand into a structured case study with context, implementation details, and results. Design tokens keep both color themes consistent, while the WebGL background provides the signature motion.</p><p>The assistant answers questions about the work through a serverless API. The interface has a compact mobile entry point and an expanded view for longer questions.</p>',
      features: [
        { title: 'Responsive project storytelling', text: 'Featured work pairs the problem, scope, and results with large previews. Smaller experiments appear in an image-led grid.', image: '/assets/optimized/portfolio_dark.jpg', caption: 'Dark theme and project presentation.' },
        { title: 'Theme and motion controls', text: 'A stored theme preference avoids a color flash on load. Reduced-motion preferences disable smooth scrolling and the WebGL effect.', image: '/assets/optimized/portfolio_light.jpg', caption: 'Light theme uses the same content hierarchy.' },
        { title: 'Portfolio assistant', text: 'A Vercel function validates requests, limits usage, retrieves project context when available, and returns concise answers about the portfolio.' }
      ],
      technicalText: '<p>The site is built as a React and Vite application with modular CSS. Project images use responsive WebP sources, and the case study viewer loads only when opened. The WebGL background is optional for visitors who prefer reduced motion.</p><p>The main engineering trade-off is visual weight: the WebGL engine adds meaningful download and GPU cost, so the simpler fallback and mobile experience are important parts of the design.</p>',
      techHighlights: [
        { title: 'Responsive media', text: 'Project cards serve smaller image variants on narrow screens and defer image loading below the fold.' },
        { title: 'Progressive detail', text: 'The homepage is a scan path; case studies carry the architecture and evaluation detail for interested readers.' }
      ],
      pipeline: ['Load the theme preference before React renders', 'Render the hero and selected work', 'Load the WebGL effect when motion is enabled', 'Open case study content on demand'],
      metrics: [
        { label: 'Framework', value: 'React + Vite' },
        { label: 'Themes', value: 'Dark / Light' },
        { label: 'Case studies', value: 'Loaded on demand' }
      ],
      resultsNote: 'This is an evolving portfolio. Performance and accessibility should be checked against the deployed build on real devices.',
      designPhilosophy: '<p>Interaction should support the evidence. The best effect is one that helps a visitor remember the work after they leave.</p>'
    }
  },
  {
    id: 5,
    slug: 'tabvault',
    title: 'TabVault: Browser Memory Layer',
    statusTag: 'In progress',
    date: 'June 2026',
    description: 'A Manifest V3 extension that archives idle tabs to a local vault and brings them back at the same scroll position, in the same tab group.',
    image: '/assets/optimized/tabvault_card_v2.jpg',
    cardImage: '/assets/optimized/tabvault_banner_v2.jpg', // shaped for the More projects card
    readMore: '#',
    technologies: ['React 18', 'TypeScript', 'Vite 6 + CRXJS', 'Dexie.js (IndexedDB)', 'Zustand 5', 'Tailwind CSS 4', '@tanstack/react-virtual'],
    liveLink: 'https://github.com/Atharav001/TabVault-Extension',
    urlBar: 'github.com/Atharav001/TabVault-Extension',
    tabTag: 'Browser Tab Memory Layer',
    caseStudy: '#',
    caseStudyDetails: {
      role: 'Solo extension developer',
      techStack: 'React 18, TypeScript 5, Vite 6 + CRXJS, Tailwind CSS 4, Dexie.js (IndexedDB), Zustand, @dnd-kit, @tanstack/react-virtual, Manifest V3 service worker',
      platform: 'Chrome / Brave extension (Manifest V3)',
      problemLead: 'Dozens of open tabs cost memory and focus, but closing them loses where you were: the scroll position, the tab group, the session it belonged to.',
      problemTitle: 'Tab clutter versus lost context',
      problemText: '<p>Research and development work leaves dozens of tabs open across windows and tab groups.</p><p>Bookmark-style savers keep the URL but drop the scroll position and group name and colour, so restoring feels like starting over.</p><p>Browsing history is personal; the archive should stay on the device.</p>',
      solutionTitle: 'Archive automatically, restore exactly',
      solutionText: '<p>A Manifest V3 service worker checks every five minutes and archives tabs that have been inactive for two hours (configurable). Each archived tab keeps its scroll position and tab-group name and colour in a local IndexedDB vault, and restoring reopens it at the same spot. Pinned tabs are never touched, and with 50 or more tabs open a memory-pressure mode archives the five oldest.</p>',
      features: [
        {
          title: 'Restore where you left off',
          text: 'Restoring reopens the page at its saved scroll position, back inside a tab group with the same name and colour. A mass archive shows an Undo toast for ten seconds.'
        },
        {
          title: 'One-click capture from anywhere',
          text: 'The toolbar popup sends the current tab, window or every open window to the vault. “Snapshot Today” saves a whole window as a dated session, and the right-click menu saves any page or link without opening it.',
          image: '/assets/optimized/tabvault_popup.jpg',
          caption: 'Toolbar popup with the archive and snapshot actions.'
        },
        {
          title: 'A side panel built for big vaults',
          text: 'Search, collection filters, list or card view, and drag-onto-collection organising with @dnd-kit. The list is virtualised with @tanstack/react-virtual, and bulk actions have keyboard shortcuts (Delete, R, Cmd/Ctrl+A).'
        },
        {
          title: 'Local-first and portable',
          text: 'Everything lives in IndexedDB through Dexie, and the toolbar badge shows the live vault count. The whole vault can be exported as Markdown grouped by collection.'
        }
      ],
      technicalText: 'A Manifest V3 service worker with chrome.alarms, chrome.tabs, chrome.scripting, chrome.sidePanel and chrome.contextMenus; React UI in the popup and side panel, with shared state in Zustand.',
      pipeline: [
        'Alarm fires every 5 minutes, or the user archives from the popup or right-click menu',
        'Service worker finds tabs inactive past the threshold (pinned tabs skipped)',
        'Scroll position and tab-group details are captured',
        'Entry saved to the local Dexie vault; the tab closes',
        'Restore reopens the page, regroups it and scrolls back'
      ],
      metrics: [
        { label: 'Default inactivity before auto-archive', value: '2 h' },
        { label: 'Open tabs that trigger memory-pressure mode', value: '50+' },
        { label: 'Undo window after a mass archive', value: '10 s' },
      ],
      resultsNote: 'In progress. Archiving, snapshots, collections, bulk actions, both themes and Markdown export are implemented; the extension is loaded unpacked from the build.',
      designPhilosophy: 'A tab manager earns trust by being reversible. Exact restore, pinned-tab safety and a ten-second undo made automatic archiving something people can leave switched on.',
    }
  },
  {
    id: 8,
    slug: 'precicast',
    title: 'PreciCast — Comparing physics and AI rainfall forecasts',
    date: '2026',
    description: 'A deployed comparison of ECMWF IFS and AIFS seven-day rainfall forecasts, with separate ensemble ranges and historical context. In a 120 city-day retrospective against ERA5, an experimental weighted blend did not outperform AIFS alone.',
    image: '/assets/optimized/precicast_mockup.jpg',
    cardImage: '/assets/optimized/precicast_banner_v2.jpg', // shaped for the More projects card
    readMore: '#',
    technologies: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS', 'Recharts', 'Leaflet', 'Open-Meteo', 'Vercel'],
    liveLink: 'https://precipitation-forecast.vercel.app/',
    repoLink: 'https://github.com/Atharav001/precipitation-forecast-comparison',
    urlBar: 'precipitation-forecast.vercel.app',
    tabTag: 'Weather Forecast Comparison',
    caseStudy: '#',
    caseStudyDetails: {
      role: 'Solo developer',
      techStack: 'Next.js, React, TypeScript, Tailwind CSS, Recharts, Leaflet, Open-Meteo, Vercel',
      platform: 'Deployed web application and retrospective evaluation',
      problemLead: 'A single rainfall number hides uncertainty. PreciCast places physics-based IFS and AI-based AIFS forecasts side by side, without treating disagreement as a validated warning.',
      problemTitle: 'A forecast needs context, not just one number',
      problemText: '<p>A single rainfall total can hide how differently weather models see the coming week. I wanted people to inspect where ECMWF’s IFS and AIFS forecasts agree or differ, while making clear that disagreement does not prove either model is more accurate or predict danger.</p>',
      solutionTitle: 'A transparent seven-day comparison',
      solutionText: '<p>PreciCast lets users search for a city and compare seven daily precipitation totals from IFS and AIFS. It labels days when their difference crosses a documented threshold, shows each model’s ensemble range separately, adds seasonal context from ERA5 reanalysis, and marks the location on a map.</p><p>It compares existing forecasts; it does not train a weather model. The disagreement badge is a comparison cue, not a validated warning.</p>',
      features: [
        { title: 'The models stay separate', text: 'The interface puts IFS and AIFS daily totals and ensemble ranges side by side so visitors can see what each model actually reports.', image: '/assets/optimized/precicast_mockup.jpg', caption: 'PreciCast’s deployed interface, shown from a real screenshot of the app.' },
        { title: 'Data handling and failure states', text: 'Next.js Server Components fetch and validate forecast data. Checks cover missing model values, malformed dates and units, invalid coordinates, and upstream failures. A failed live point forecast produces a retry state instead of an expired snapshot.' },
        { title: 'Context with explicit limits', text: 'ERA5 adds seasonal context, but it is reanalysis rather than independent rain-gauge truth. The disagreement badge shows a threshold crossing; it does not establish forecast skill.' },
      ],
      technicalText: '<p>I built a reproducible retrospective comparison of IFS, AIFS, an equal blend, and an experimental weighted blend on 120 paired city-days from archived model runs. ERA5 reanalysis served as the comparison reference. Their mean absolute errors were 2.573 mm, 2.204 mm, 2.318 mm, and 2.359 mm respectively. AIFS alone performed best in this small sample, so the weighted blend remains visibly labelled experimental.</p><p>Matching displayed values to the provider verifies data handling; it does not verify whether future predictions come true. A station-data pilot yielded only 12 same-date pairs with unconfirmed accumulation windows, which is insufficient to calibrate the blend or badges.</p>',
      techHighlights: [
        { title: 'Reproducible retrospective evaluation', text: 'Compared four forecast approaches on the same 120 paired city-days against ERA5 reanalysis, and reported the result even though the proposed blend did not win.' },
        { title: 'Honest uncertainty cues', text: 'Kept model disagreement, ensemble spread, historical context, and the experimental blend distinct rather than presenting a single confidence or danger score.' },
      ],
      pipeline: ['Search for a city and validate its coordinates', 'Fetch and validate IFS and AIFS daily rainfall values', 'Present seven-day totals and each model’s ensemble range', 'Mark threshold-based disagreement with its explanation', 'Show ERA5 context and retry on live forecast failure'],
      metrics: [
        { label: 'Retrospective comparison', value: '120 city-days' },
        { label: 'AIFS MAE', value: '2.204 mm' },
        { label: 'Experimental blend MAE', value: '2.359 mm' },
      ],
      resultsNote: 'IFS: 2.573 mm; equal blend: 2.318 mm. ERA5 is reanalysis, not independent gauge truth. This sample does not establish future forecast skill.',
      designPhilosophy: '<p>The next research step is a larger, time-aligned observational benchmark before changing weights or making accuracy claims. The current app is a comparison and evaluation prototype, not a weather warning system.</p>',
    },
  }
];
