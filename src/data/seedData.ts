import type { BlogComment, BlogPost, PostReport, UserProfile } from '../types';

export const SEED_USERS: UserProfile[] = [
  {
    uid: 'user_clara',
    displayName: 'Clara Bennett',
    email: 'clara@thefarmingfoundation.org',
    photoURL: '',
    bio: 'Editorial designer writing about print craft, calm software, and visual hierarchy.',
    role: 'user',
    isBanned: false,
    savedPostIds: ['post_kyoto_craft', 'post_pocket_notebooks'],
    createdAt: '2026-08-14T09:00:00.000Z',
  },
  {
    uid: 'user_nadia',
    displayName: 'Nadia Patel',
    email: 'nadia@thefarmingfoundation.org',
    photoURL: '',
    bio: 'Independent engineer focused on local-first software, tools for thought, and durable web architecture.',
    role: 'user',
    isBanned: false,
    savedPostIds: ['post_design_craft'],
    createdAt: '2026-09-02T11:30:00.000Z',
  },
  {
    uid: 'user_kenji',
    displayName: 'Kenji Takahashi',
    email: 'kenji@thefarmingfoundation.org',
    photoURL: '',
    bio: 'Travel essayist and architectural photographer documenting quiet craft workshops across East Asia.',
    role: 'user',
    isBanned: false,
    savedPostIds: ['post_slow_mornings'],
    createdAt: '2026-09-21T07:15:00.000Z',
  },
  {
    uid: 'user_marcus',
    displayName: 'Marcus Hale',
    email: 'marcus@thefarmingfoundation.org',
    photoURL: '',
    bio: 'Former magazine publisher writing about independent media economics and long-horizon businesses.',
    role: 'user',
    isBanned: false,
    savedPostIds: ['post_focused_tech'],
    createdAt: '2026-10-05T15:40:00.000Z',
  },
  {
    uid: 'admin_thefarmingfoundation',
    displayName: 'Editorial Admin',
    email: 'admin@blog.com',
    photoURL: '',
    bio: 'Managing editor overseeing community submissions and quality standards at The Farming Foundation.',
    role: 'admin',
    isBanned: false,
    savedPostIds: [],
    createdAt: '2026-07-01T08:00:00.000Z',
  },
];

export const SEED_POSTS: BlogPost[] = [
  {
    id: 'post_design_craft',
    title: 'The Quiet Return of Tactile Print in Digital Product Design',
    excerpt:
      'Why product teams are studying linen-bound monographs, generous page margins, and physical paper pacing to make screens feel calmer.',
    content: `## Reading Is a Spatial Act

When we open a well-printed book, the paper makes an unspoken promise: nothing on this page will blink, slide in uninvited, or interrupt the middle of a sentence. For nearly two decades, digital product teams treated that stillness as a limitation to overcome. Today, the pendulum is quietly swinging back.

Across independent studios, designers are pinning uncoated paper proofs beside Figma frames. They are studying how a 16-page quarterly paces dense essays alongside quiet breathing room, and why hairline dividers outlast heavy drop shadows.

> Stillness is not the absence of design. It is the confidence to let typography and proportion carry the conversation.

## Three Principles Borrowed from Paper

- **Respect the margin:** Generous outer space makes long-form prose easier to scan on a phone screen than wall-to-wall text.
- **Pair two deliberate voices:** A warm serif for sustained reading paired with a crisp grotesque for navigation creates instant hierarchy.
- **Keep ornament rare:** When every card shouts with color, nothing actually stands out.

The best modern software feels less like a cockpit and more like a favorite desk lamp — ready when you need focus, invisible once you begin thinking.

## Starting Small in Your Next Release

Try removing half the borders from one screen this week. Replace boxed metadata pills with a quiet line of text separated by subtle dots. You will be surprised how quickly the writing itself steps forward.`,
    category: 'Design',
    tags: ['design', 'typography', 'editorial', 'print', 'craft'],
    coverImage: '/src/assets/images/cover_design_craft_1798627686906.jpg',
    authorId: 'user_clara',
    authorName: 'Clara Bennett',
    authorAvatar: '',
    authorBio: 'Editorial designer writing about print craft, calm software, and visual hierarchy.',
    readTime: 4,
    status: 'published',
    views: 1240,
    likesCount: 164,
    commentsCount: 3,
    sharesCount: 42,
    savesCount: 98,
    createdAt: '2026-12-27T09:15:00.000Z',
    updatedAt: '2026-12-27T09:15:00.000Z',
  },
  {
    id: 'post_focused_tech',
    title: 'Why Small, Focused Software Is Outlasting Giant Platforms',
    excerpt:
      'Bloated suites compete for every hour of your day. A new generation of lightweight tools wins by doing one clear job extraordinarily well.',
    content: `## The Weight of Everything Apps

Every few years, a promising writing tool tries to become a spreadsheet, a chat room, a project board, and an assistant all at once. The first release feels magical; by year four, opening a blank page takes three clicks and four seconds of waiting.

Meanwhile, small single-purpose tools quietly accumulate fiercely loyal readers and builders. Their advantage is not marketing budget — it is **architectural restraint**.

## What Makes a Tool Feel Light

1. **Instant boot time:** You should be typing before your original thought fades.
2. **Predictable local ownership:** Files and notes stored in open formats survive company pivots.
3. **Clear visual boundaries:** Every icon on screen earns its square pixels through daily use.

> Software ages like architecture: the structures built with honest materials and simple joints stay standing longest.

When teams stop chasing feature parity checklists, they rediscover something far harder to copy — a cohesive point of view. Readers feel that care immediately in every tap, transition, and saved draft.`,
    category: 'Tech',
    tags: ['tech', 'software', 'craft', 'productivity'],
    coverImage: '/src/assets/images/cover_focused_tech_1798627686549.jpg',
    authorId: 'user_nadia',
    authorName: 'Nadia Patel',
    authorAvatar: '',
    authorBio: 'Independent engineer focused on local-first software, tools for thought, and durable web architecture.',
    readTime: 3,
    status: 'published',
    views: 980,
    likesCount: 129,
    commentsCount: 2,
    sharesCount: 38,
    savesCount: 74,
    createdAt: '2026-12-25T14:20:00.000Z',
    updatedAt: '2026-12-25T14:20:00.000Z',
  },
  {
    id: 'post_slow_mornings',
    title: 'Designing a One-Hour Morning Before the Notifications Begin',
    excerpt:
      'A practical field guide to reclaiming the quietest sixty minutes of the day with coffee, paper, and zero scrolling.',
    content: `## Protecting the First Hour

The tone of an entire afternoon is often decided in the first twelve minutes after waking up. Checking headlines or inbox previews in bed trains the nervous system to begin the day reacting to someone else's urgency.

A year ago, I moved my phone charger across the hallway and replaced that reflex with a simple kitchen table ritual: boiling water, a ceramic dripper, and an open notebook.

## The Three-Part Rhythm

- **Minutes 0–15:** Water, sunlight, and making coffee slowly without background audio.
- **Minutes 15–40:** One essay, two book chapters, or longhand pages before any screen lights up.
- **Minutes 40–60:** Choosing the single task that would make the day feel complete.

> Attention is a renewable resource, but only if you stop spending it before breakfast.

This habit requires no expensive hardware or complicated tracking apps. It simply asks for a physical boundary between sleep and the open internet.`,
    category: 'Lifestyle',
    tags: ['lifestyle', 'habits', 'focus', 'mornings'],
    coverImage: '/src/assets/images/cover_slow_mornings_1798627685488.jpg',
    authorId: 'user_clara',
    authorName: 'Clara Bennett',
    authorAvatar: '',
    authorBio: 'Editorial designer writing about print craft, calm software, and visual hierarchy.',
    readTime: 3,
    status: 'published',
    views: 1520,
    likesCount: 204,
    commentsCount: 1,
    sharesCount: 61,
    savesCount: 132,
    createdAt: '2026-12-22T07:45:00.000Z',
    updatedAt: '2026-12-22T07:45:00.000Z',
  },
  {
    id: 'post_kyoto_craft',
    title: 'Forty-Eight Hours in Kyoto’s Back-Alley Woodworking Studios',
    excerpt:
      'Stepping past the temple crowds into quiet cedar workshops where third-generation joiners still tune hand planes by ear.',
    content: `## Beyond the Main Avenues

Three blocks west of the river, Kyoto slows to the rhythm of cedar shavings curling off a blade. Inside a narrow wooden storefront with translucent shoji screens, Haruo Takeda checks the flatness of a cypress beam by sliding his fingertips slowly across the grain.

No machine hums in the room. Only the crisp whisper of a \`kanna\` plane pulling ribbons thin enough to read newsprint through.

## Listening to the Material

Takeda explains that wood continues breathing long after a house is built. Humidity shifts every season, so joinery relies on interlocking geometry rather than rigid steel screws.

> A well-fitted joint forgives time. When two pieces respect each other’s movement, they last a century.

## Notes for Curious Travelers

- Visit mid-morning when natural light fills the workbench windows.
- Ask before lifting tools; many blades are personally balanced to the maker’s palm.
- Carry cash for small studio editions like cedar coasters or hand-cut chopsticks.

Leaving the shop at dusk, the scent of hinoki stayed on my coat for two days — a small reminder that patience leaves its own unmistakable finish.`,
    category: 'Travel',
    tags: ['travel', 'kyoto', 'craft', 'architecture'],
    coverImage: '/src/assets/images/cover_kyoto_craft_1798627686742.jpg',
    authorId: 'user_kenji',
    authorName: 'Kenji Takahashi',
    authorAvatar: '',
    authorBio: 'Travel essayist and architectural photographer documenting quiet craft workshops across East Asia.',
    readTime: 4,
    status: 'published',
    views: 870,
    likesCount: 112,
    commentsCount: 1,
    sharesCount: 29,
    savesCount: 64,
    createdAt: '2026-12-19T12:10:00.000Z',
    updatedAt: '2026-12-19T12:10:00.000Z',
  },
  {
    id: 'post_calm_business',
    title: 'Lessons from Independent Publishers Who Stayed Profitable for Thirty Years',
    excerpt:
      'What small quarterly journals and literary presses teach modern founders about trust, retention, and sustainable growth.',
    content: `## Longevity Over Hypergrowth

Every decade brings a wave of ad-funded media giants promising to reinvent reading at massive scale. Most vanish once platform algorithms shift. Meanwhile, dozens of quiet independent publishers keep mailing thoughtful issues to the same loyal subscribers thirty years later.

I spent the autumn interviewing six editors who run profitable teams of fewer than ten people. Their playbooks sounded strikingly similar.

## Shared Habits of Enduring Presses

1. **Direct reader relationships:** Mailing lists and paid memberships never rely on a single social feed.
2. **Consistent editorial voice:** Subscribers stay for a recognizable point of view, not viral headlines.
3. **Deliberate publishing cadence:** Fewer, sharper essays outperform daily filler every single quarter.

When you measure success by how many readers still keep issue one on their bookshelf, every business decision becomes clearer.`,
    category: 'Business',
    tags: ['business', 'publishing', 'strategy', 'media'],
    coverImage: '/src/assets/images/cover_calm_business_1798627687004.jpg',
    authorId: 'user_marcus',
    authorName: 'Marcus Hale',
    authorAvatar: '',
    authorBio: 'Former magazine publisher writing about independent media economics and long-horizon businesses.',
    readTime: 3,
    status: 'published',
    views: 640,
    likesCount: 78,
    commentsCount: 0,
    sharesCount: 19,
    savesCount: 51,
    createdAt: '2026-12-15T16:00:00.000Z',
    updatedAt: '2026-12-15T16:00:00.000Z',
  },
  {
    id: 'post_pocket_notebooks',
    title: 'What Ten Years of Pocket Notebooks Taught Me About Memory',
    excerpt:
      'Flipping back through thirty-two dog-eared booklets reveals why imperfect observations outshine carefully curated timelines.',
    content: `## Small Pages Lower the Stakes

Blank hardcover journals intimidate people into writing overly polished summaries. A cheap stitched pocket notebook invites messy truth: grocery reminders beside overheard café dialogue, half-finished diagrams, and train platform numbers scribbled in the rain.

Stacked on a desk corner, thirty-two filled booklets look less like literature and more like proof of attention paid.

## Surprising Patterns in Old Margins

- **Micro-observations age best:** What the weather smelled like beats what big headline dominated that week.
- **Handwriting slows thought:** By the time ink dries on a sentence, you know whether you actually believe it.
- **Paper never notifies you:** Re-reading an older volume feels like sitting down with a younger version of yourself.

> You do not keep a notebook to record everything that happened. You keep it so the small things do not quietly evaporate.

If you have never carried one, slip an inexpensive booklet into your jacket pocket tomorrow. Fill page one with today’s date and a single honest sentence.`,
    category: 'Personal',
    tags: ['personal', 'writing', 'memory', 'notebooks'],
    coverImage: '/src/assets/images/cover_pocket_notebooks_1798627686933.jpg',
    authorId: 'user_kenji',
    authorName: 'Kenji Takahashi',
    authorAvatar: '',
    authorBio: 'Travel essayist and architectural photographer documenting quiet craft workshops across East Asia.',
    readTime: 3,
    status: 'published',
    views: 1105,
    likesCount: 147,
    commentsCount: 1,
    sharesCount: 34,
    savesCount: 89,
    createdAt: '2026-12-28T11:30:00.000Z',
    updatedAt: '2026-12-28T11:30:00.000Z',
  },
  {
    id: 'post_pending_sample',
    title: 'Field Notes on Building Neighborhood Book Swaps That Last',
    excerpt:
      'How three blocks in Portland turned a cedar sidewalk cabinet into a thriving community reading room with zero apps.',
    content: `## Weatherproofing Comes First

Before thinking about curation or signage, every good sidewalk library begins with roof overhang and cedar oil. Rain destroys enthusiasm faster than an empty shelf ever could.

Over six months, our block learned a few simple rules that kept the cabinet lively and welcoming for both children and late-night commuters.

## What Actually Circulates

- **Paperback novels** move twice as fast as hardcovers.
- **Short essays and travel writing** disappear within forty-eight hours.
- **Handwritten recommendation slips** tucked inside the front cover double the chance someone reads a book.

When neighbors leave a note in the margin, a simple wooden box starts acting like a living room shared by the whole street.`,
    category: 'Lifestyle',
    tags: ['community', 'books', 'neighborhood', 'lifestyle'],
    coverImage: '/src/assets/images/cover_calm_business_1798627687004.jpg',
    authorId: 'user_clara',
    authorName: 'Clara Bennett',
    authorAvatar: '',
    authorBio: 'Editorial designer writing about print craft, calm software, and visual hierarchy.',
    readTime: 2,
    status: 'pending',
    views: 0,
    likesCount: 0,
    commentsCount: 0,
    sharesCount: 0,
    savesCount: 0,
    createdAt: '2026-12-29T18:00:00.000Z',
    updatedAt: '2026-12-29T18:00:00.000Z',
  },
  {
    id: 'post_draft_sample',
    title: 'Notes Toward a Calmer Weekend Reading List',
    excerpt:
      'A working outline on choosing fewer books per season and rereading old favorites with fresh margins.',
    content: `## Working Outline

Start with the difference between reading for velocity and reading for warmth. Mention the joy of underlining passages in pencil instead of saving dozens of unread browser tabs.`,
    category: 'Personal',
    tags: ['reading', 'personal', 'notes'],
    coverImage: '/src/assets/images/cover_pocket_notebooks_1798627686933.jpg',
    authorId: 'user_clara',
    authorName: 'Clara Bennett',
    authorAvatar: '',
    authorBio: 'Editorial designer writing about print craft, calm software, and visual hierarchy.',
    readTime: 1,
    status: 'draft',
    views: 0,
    likesCount: 0,
    commentsCount: 0,
    sharesCount: 0,
    savesCount: 0,
    createdAt: '2026-12-29T20:10:00.000Z',
    updatedAt: '2026-12-29T20:10:00.000Z',
  },
];

export const SEED_COMMENTS: BlogComment[] = [
  {
    id: 'cmt_1',
    postId: 'post_design_craft',
    authorId: 'user_nadia',
    authorName: 'Nadia Patel',
    authorAvatar: '',
    body: 'Removing half the borders from our settings screen last month immediately made the copy feel calmer and twice as readable.',
    createdAt: '2026-12-27T11:20:00.000Z',
  },
  {
    id: 'cmt_2',
    postId: 'post_design_craft',
    parentId: 'cmt_1',
    authorId: 'user_clara',
    authorName: 'Clara Bennett',
    authorAvatar: '',
    body: 'It really is wild how much visual calm returns the moment you lean on whitespace instead of extra boxes.',
    createdAt: '2026-12-27T12:05:00.000Z',
  },
  {
    id: 'cmt_3',
    postId: 'post_design_craft',
    authorId: 'user_marcus',
    authorName: 'Marcus Hale',
    authorAvatar: '',
    body: 'Every magazine designer I have worked with repeats that exact line about margins doing the quiet heavy lifting.',
    createdAt: '2026-12-28T08:40:00.000Z',
  },
  {
    id: 'cmt_4',
    postId: 'post_focused_tech',
    authorId: 'user_kenji',
    authorName: 'Kenji Takahashi',
    authorAvatar: '',
    body: 'Instant boot time alone keeps me loyal to smaller writing tools. Zero friction when a paragraph hits.',
    createdAt: '2026-12-26T09:15:00.000Z',
  },
  {
    id: 'cmt_5',
    postId: 'post_focused_tech',
    authorId: 'user_clara',
    authorName: 'Clara Bennett',
    authorAvatar: '',
    body: 'Local ownership matters so much too — open formats give readers real peace of mind.',
    createdAt: '2026-12-26T14:50:00.000Z',
  },
  {
    id: 'cmt_6',
    postId: 'post_slow_mornings',
    authorId: 'user_marcus',
    authorName: 'Marcus Hale',
    authorAvatar: '',
    body: 'Moving the phone charger out of the bedroom was the single highest-leverage habit change of my year.',
    createdAt: '2026-12-23T06:30:00.000Z',
  },
  {
    id: 'cmt_7',
    postId: 'post_kyoto_craft',
    authorId: 'user_nadia',
    authorName: 'Nadia Patel',
    authorAvatar: '',
    body: 'That line about a well-fitted joint forgiving time gave me chills. Lovely dispatch.',
    createdAt: '2026-12-20T18:10:00.000Z',
  },
  {
    id: 'cmt_8',
    postId: 'post_pocket_notebooks',
    authorId: 'user_clara',
    authorName: 'Clara Bennett',
    authorAvatar: '',
    body: 'Small stitched notebooks completely cured my blank-page hesitation.',
    createdAt: '2026-12-28T16:45:00.000Z',
  },
];

export const SEED_REPORTS: PostReport[] = [
  {
    id: 'rep_1',
    postId: 'post_calm_business',
    postTitle: 'Lessons from Independent Publishers Who Stayed Profitable for Thirty Years',
    reporterId: 'user_nadia',
    reporterName: 'Nadia Patel',
    reason: 'Factual inaccuracy or misinformation',
    details: 'Would love a quick verification note on the sample size of the six interviewed editors.',
    status: 'open',
    createdAt: '2026-12-29T10:20:00.000Z',
  },
];
