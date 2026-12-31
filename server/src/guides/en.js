// Les guides en anglais. Le format est expliqué dans index.js.
export default {
  title: "42 intra guides",
  intro: "Short answers to the questions that keep coming up about the intra, the clusters and the curriculum.",
  more: "More guides",
  updated: "Updated on",
  unofficial: "Made by a student, not affiliated with 42. The official intranet is at intra.42.fr.",
  getTitle: "Try 42 Intra Refresh",
  getText: "A free and open source extension for Chrome, Brave, Edge, Opera and Firefox. It takes a minute to install.",
  list: [
    {
      id: "intra", slug: "42-intra", name: "42 intra: login and addresses",
      title: "42 intra: login, useful addresses and the v3 profile",
      desc: "Sign in to the 42 school intra, recover a lost password, and go straight to your profile, the clusters, your projects or the Holy Graph.",
      h1: "The 42 intra, page by page",
      lead: "The intra is the internal website for 42 school students: projects, evaluations, logtime, events and clusters. Here is where everything lives.",
      parts: [
        ["Signing in to the 42 intra", `<p>The official address is <a href="https://intra.42.fr">intra.42.fr</a>. You need a 42 account, with the login your campus gave you.</p>
<p>Lost your password? The only page to use is 42's own: <a href="https://signin.intra.42.fr/users/password/new">signin.intra.42.fr</a>. Never type your 42 password on a site whose address does not end in <code>.intra.42.fr</code>.</p>`],
        ["Addresses worth bookmarking", `<div class="table"><table>
<thead><tr><th>Page</th><th>What it is for</th></tr></thead><tbody>
<tr><td><a href="https://profile.intra.42.fr">profile.intra.42.fr</a></td><td>Home and profile: level, logtime, agenda, evaluations</td></tr>
<tr><td><a href="https://profile.intra.42.fr/slots">profile.intra.42.fr/slots</a></td><td>Your evaluation slots</td></tr>
<tr><td><a href="https://projects.intra.42.fr/projects/list">projects.intra.42.fr/projects/list</a></td><td>The list of projects</td></tr>
<tr><td><a href="https://projects.intra.42.fr/projects/graph">projects.intra.42.fr/projects/graph</a></td><td>The <a href="@graph">Holy Graph</a></td></tr>
<tr><td><a href="https://meta.intra.42.fr/clusters">meta.intra.42.fr/clusters</a></td><td>The <a href="@clusters">cluster map</a></td></tr>
<tr><td><a href="https://elearning.intra.42.fr">elearning.intra.42.fr</a></td><td>Course videos</td></tr>
<tr><td><a href="https://shop.intra.42.fr">shop.intra.42.fr</a></td><td>The shop, paid with wallet points</td></tr>
<tr><td><a href="https://companies.intra.42.fr">companies.intra.42.fr</a></td><td>Internship and job offers</td></tr>
<tr><td><a href="https://profile-v3.intra.42.fr">profile-v3.intra.42.fr</a></td><td>The <a href="@v3">new profile, known as v3</a></td></tr>
</tbody></table></div>`],
        ["Old profile or v3 profile", `<p>Two versions of the profile exist right now. The old one is at <code>profile.intra.42.fr</code>, the new one at <code>profile-v3.intra.42.fr</code>. If your profile changed overnight, your account moved to v3: <a href="@v3">here is what changes and how to choose</a>.</p>`],
        ["Making the intra nicer to use", `<p>The intra has no real appearance settings. Browser extensions fill the gap: dark theme, cards you can move, a clearer cluster map. <a href="@home">42 Intra Refresh</a> is one of them, and the <a href="@extensions">extension comparison</a> covers the others too.</p>`],
      ],
    },
    {
      id: "extensions", slug: "42-intra-extensions", name: "Extensions for the 42 intra",
      title: "42 school extensions: which one for the intra?",
      desc: "42 Intra Refresh, Improved Intra 42, Better Intra: what each Chrome and Firefox extension for the 42 school intra does, and which one fits you.",
      h1: "Which extension for the 42 intra?",
      lead: "Several students have built extensions that improve the intra. They are free, and they do not all do the same thing.",
      parts: [
        ["The comparison", `<p>To be upfront: this is the website of 42 Intra Refresh. The other extensions are described from their public pages, read on 31 December 2026.</p>
<div class="table"><table>
<thead><tr><th>Extension</th><th>What it does best</th><th>Browsers</th></tr></thead><tbody>
<tr><td><a href="@home">42 Intra Refresh</a></td><td>Looks and customization: {n} styles, cards you can move, decorated profiles, redrawn clusters and Holy Graph. Old profile and v3.</td><td>Chrome, Brave, Edge, Opera, Firefox</td></tr>
<tr><td><a href="https://github.com/FreekBes/improved_intra">Improved Intra 42</a></td><td>The best known: dark theme, colour schemes, profile banner, stars for outstanding projects, logtime totals per week and month.</td><td>Chrome, Firefox (from GitHub)</td></tr>
<tr><td><a href="https://github.com/nicopasla/better-intra">Better Intra</a></td><td>Built for the v3 profile: logtime calendar, cluster map, shortcuts, evaluation notifications. Some features are for Belgium only.</td><td>Chrome, Firefox</td></tr>
</tbody></table></div>`],
        ["Which one should you pick?", `<ul>
<li><b>You want to change how the intra looks and build your own page:</b> 42 Intra Refresh.</li>
<li><b>You want a simple dark theme on the old intra:</b> Improved Intra 42 has done that for years.</li>
<li><b>You are on v3 and mostly want tools:</b> look at Better Intra, especially on a Belgian campus.</li>
<li><b>You only want a stylesheet:</b> CSS themes for the Stylus extension also exist on GitHub.</li>
</ul>`],
        ["Can you install several?", `<p>42 Intra Refresh accounts for Improved Intra 42 and can run next to it. Two extensions that recolour the same page will still get in each other's way, so keep only one theme on. If a page looks broken, turn them off one at a time to find the cause.</p>`],
        ["Before you install any extension", `<p>An extension for the intra can read the intra pages you open. Take three minutes to check:</p>
<ul><li>that its code is public;</li><li>that it only asks for the sites it needs;</li><li>what it keeps about you, and how to erase it.</li></ul>
<p>For 42 Intra Refresh, the code is <a href="https://github.com/Zeky69/intra-refresh">on GitHub</a>, and what is stored is listed in <a href="/en#privacy">the privacy section</a>.</p>`],
      ],
    },
    {
      id: "themes", slug: "42-intra-themes", name: "Themes and dark mode",
      title: "42 intra themes: dark mode and {n} free styles",
      desc: "Turn on dark mode for the 42 intra or change its whole look: {n} free themes for Chrome and Firefox, with pictures and the steps to install them.",
      h1: "Themes for the 42 intra",
      lead: "The intra has no built-in dark mode. With an extension, one click darkens it or changes its look completely.",
      parts: [
        ["Dark mode on the 42 intra", `<ol>
<li>Install 42 Intra Refresh from the <a href="@home">website</a>: Chrome, Brave, Edge, Opera or Firefox.</li>
<li>Reload the intra. The starting style is already dark.</li>
<li>Click the extension's icon to pick another style or colour.</li>
</ol><p>Each style can be tuned: background, cards, fonts, corners, progress bars. The colour follows your coalition, or any colour you like.</p>`],
        ["Some themes in pictures", `<p>The same information, in the same place, with a different look.</p>`, "looks"],
        ["All {n} styles", `<p>From quiet ones (Line, Graphite, Paper) to fully drawn ones (Manga, Anime, Kitsune, Sakura, Oni), with light styles such as Porcelain or Swiss in between.</p>`, "names"],
        ["A style for your profile only", `<p>Your profile can wear a different style from the rest of the intra, with a banner, a frame for your picture and stickers. Others see it if they have the extension, unless you turn sharing off. A style can also be shared with a simple link.</p>`],
      ],
    },
    {
      id: "v3", slug: "42-intra-v3", name: "The v3 profile",
      title: "42 intra v3: turn it on, leave it, customize it",
      desc: "The v3 profile of the 42 intra: its address, how to move from the old profile to the new one, how to go back, and how to customize it.",
      h1: "The 42 intra v3",
      lead: "v3 is the new version of the intra profile. It has its own address, and everyone can still move in or out of it.",
      parts: [
        ["Where is the v3 profile?", `<p>At <a href="https://profile-v3.intra.42.fr">profile-v3.intra.42.fr</a>. Once your account is on v3, the old home page and old profiles send you there. Projects, the Holy Graph and the clusters keep their usual addresses.</p>`],
        ["Turning v3 on or off", `<ol>
<li>Open <a href="https://profile.intra.42.fr/v3_early_access">profile.intra.42.fr/v3_early_access</a> while signed in.</li>
<li>The page says which version you are using and offers to switch to the other.</li>
<li>Wait a few minutes: the change is not always immediate.</li>
</ol><p>The v3 profile is in early access. 42 may change this page or retire the old profile whenever it decides to.</p>`],
        ["My extension stopped working on v3", `<p>That is expected for an extension written for the old profile: v3 pages are built differently. 42 Intra Refresh has supported both since version 2.15, with the same styles, cards and layout. First check that your extension is up to date, then reload the page.</p>`],
        ["Customizing the v3 profile", `<p>With <a href="@home">42 Intra Refresh</a>, the “Customize” button in the top bar lets you move, resize or hide the v3 cards. A <a href="@themes">theme</a> picked on the old profile stays the same on the new one.</p>`],
      ],
    },
    {
      id: "logtime", slug: "42-logtime", name: "Logtime",
      title: "42 logtime: see your hours per week and per month",
      desc: "Where to see your logtime at 42 school, what it counts, and how to follow a weekly or monthly goal without doing the maths yourself.",
      h1: "Tracking your 42 logtime",
      lead: "Logtime is the time you spend logged in on campus computers. The intra shows it day by day; totals take a little help.",
      parts: [
        ["What logtime counts", `<p>The intra adds up your sessions on the cluster computers. Work on your own laptop usually does not count. Some campuses also count time in the building, through your badge. Your campus rules are the ones that matter, especially if a grant or an apprenticeship depends on your hours.</p>`],
        ["Where to see your hours", `<p>On your profile, the logtime calendar colours each day by the time spent; hover over a day to read its length. Other people's profiles show theirs the same way.</p>`],
        ["Getting a total per week", `<p>With <a href="@home">42 Intra Refresh</a>, the Logtime card writes the hours inside each day and can add a total for every week. You choose what is shown in “Customize”.</p>`],
        ["Setting a goal", `<p>The “Logtime goal” card takes a number of hours per week or per month and the days you come in. It tells you how much is left per day.</p>
<p>By hand: hours left ÷ days left on campus. For 35 h a week with 14 h done and 3 days to go, 21 h remain, so 7 h a day.</p>`],
      ],
    },
    {
      id: "graph", slug: "42-holy-graph", name: "The Holy Graph",
      title: "42 Holy Graph: the new and the old common core",
      desc: "The 42 school Holy Graph explained: the projects of the new common core and the old one, ring by ring, from Libft to ft_transcendence.",
      h1: "The 42 Holy Graph",
      lead: "The Holy Graph is the map of the curriculum's projects. You start in the centre with Libft and move ring by ring to ft_transcendence.",
      parts: [
        ["How to read it", `<p>Each ring is a step of the common core: finish its projects and its exam to open the next one. The specialization branches sit around the common core. The official graph is at <a href="https://projects.intra.42.fr/projects/graph">projects.intra.42.fr/projects/graph</a>.</p>`, "graph"],
        ["The new common core", `<p>Python replaces C++, and several projects involve artificial intelligence.</p>
<div class="table"><table><thead><tr><th>Ring</th><th>Projects</th></tr></thead><tbody>
<tr><td>0</td><td>Libft</td></tr>
<tr><td>1</td><td>get_next_line, ft_printf, push_swap</td></tr>
<tr><td>2</td><td>Born2beroot, Python modules 00 to 10, A-Maze-ing, Exam Rank 02</td></tr>
<tr><td>3</td><td>Codexion, Fly-in, Call Me Maybe, Exam Rank 03</td></tr>
<tr><td>4</td><td>RAG against the machine, Pac-Man, NetPractice, Exam Rank 04</td></tr>
<tr><td>5</td><td>Agent Smith or Tree_nity, The Answer Protocol, Inception, Exam Rank 05</td></tr>
<tr><td>6</td><td>ft_transcendence, Exam Rank 06</td></tr>
</tbody></table></div>`],
        ["The old common core", `<div class="table"><table><thead><tr><th>Ring</th><th>Projects</th></tr></thead><tbody>
<tr><td>0</td><td>Libft</td></tr>
<tr><td>1</td><td>get_next_line, ft_printf, Born2beroot</td></tr>
<tr><td>2</td><td>push_swap, minitalk or pipex, one graphics project (so_long, FdF or fract-ol), Exam Rank 02</td></tr>
<tr><td>3</td><td>Philosophers, minishell, Exam Rank 03</td></tr>
<tr><td>4</td><td>C++ modules 00 to 04, miniRT or cub3D, NetPractice, Exam Rank 04</td></tr>
<tr><td>5</td><td>C++ modules 05 to 09, webserv or ft_irc, Inception, Exam Rank 05</td></tr>
<tr><td>6</td><td>ft_transcendence, Exam Rank 06</td></tr>
</tbody></table></div><p>Both lists follow the intra's graph as of late December 2026. 42 may change them: if in doubt, the intra is right.</p>`],
        ["A Holy Graph you can read", `<p><a href="@home">42 Intra Refresh</a> redraws the graph without changing its shape: projects no longer touch, their names stay visible at every zoom, and search or filters find any project. It follows your version of the curriculum.</p>`],
      ],
    },
    {
      id: "clusters", slug: "42-clusters", name: "Clusters",
      title: "42 clusters: find a free seat or a friend",
      desc: "The 42 school cluster map: its address, how to read a seat name, how to find a free seat and how to see where your friends are sitting.",
      h1: "The 42 clusters",
      lead: "A cluster is a large room of computers. The intra has a live map showing who sits where, and what is free.",
      parts: [
        ["Opening the cluster map", `<p>It is at <a href="https://meta.intra.42.fr/clusters">meta.intra.42.fr/clusters</a>, once signed in. Each tab is a room or a floor. A few campuses run their own map on another site: your staff can give you the address.</p>`, "clusters"],
        ["Reading a seat name", `<p>A seat often looks like <code>k1r2p3</code>: the room (<code>k1</code>), the row (<code>r2</code>), then the place in the row (<code>p3</code>). The first letter changes from one campus to another.</p>`],
        ["Finding someone", `<p>Open their profile on the intra: if they are logged in, their seat is written at the top, otherwise the page says “Unavailable”.</p>`],
        ["A clearer map", `<p>With <a href="@home">42 Intra Refresh</a>, the map gives the number of free seats, lets you zoom and lets you pick another campus. A friends card on your home page also tells you who is online, and at which seat.</p>`],
      ],
    },
  ],
};
