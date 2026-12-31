# Changelog

## Version 5, faster on a phone

- The thumb stick pushed to its edge is now a sprint of 9 m/s, against 5.6 m/s before. Pushed two thirds of the way it is the same run as before, and only a little, a walk. A tap on ground more than 6 m off is a sprint too.
- The feet have a gait for it (`src/player/avatar/gait.ts`). A step is checked against the walls at least every 12 cm, so nobody gets through one, on a slow phone either.
- Island dash, the race on foot, keeps its old top speed, so that a phone and a laptop run the same race. Swimming is unchanged.

## Version 5, three puzzle benches

- **Which two metals make the voltage you need?** (Chemistry works, station 19): six half-cells, two leads and a safe with four bolts, each of which opens for one cell. The electrode potentials are on the screen, so the voltage can be worked out before the switch is closed.
- **Why is water bent and carbon dioxide straight?** (Chemistry works, station 20): balloons for the electron pairs, tied on until a molecule is right, and then its shape is named. Two sets of six molecules against a clock.
- **How do you fold the box that holds the most popcorn?** (station 1 of the Dome theatre): cut squares out of a card, fold it and fill it, with five sheets to a pack. The second card is 48 cm by 30 cm, and an A-Level order asks for the least card for a given volume.
- Both chemistry benches stand in the west of the yard, the popcorn stand on the theatre's forecourt. The theatre now has a group of its own, `dome-stand`, that is not drawn while the camera is in the hall.
- Each has a diagram, an A-Level part, checks and links to the owner's notes. Mdm Siti and Jia Hao have a quest each, with a badge.

## Version 5, the singing glass

- A bench with a wine glass, a loudspeaker and a screen stands beside the choir's stage on Sunset beach (`src/world/exhibits/beach/beach-glass.ts`). Campfire choir's challenge post moved 2.4 m west to make room.
- **How can a voice break a glass?** (station 3): tap the glass, look for its frequency, damp it with a cloth, pour water in, and turn the sound up until it breaks. The screen draws the resonance curve as it is measured. With a diagram, an A-Level part on forced oscillation and damping, and links to the owner's notes.
- **Shatter the glass**, a game that is sung: the microphone's sound is turned into one number, the frequency, on the device (`pitch` in `shatter-glass.model.ts`). An octave lower counts too. Without a microphone the note is found with two buttons.
- Aisyah has a second quest, The note that breaks a glass, with a badge.

## Version 5, the drone course

- A frame ten metres high with a grid on it stands at the west edge of the flying field. Rings hang in it, and a drone flies through them along a graph (`src/world/exhibits/sky/sky-curves.ts`).
- **What does each number in an equation do to its graph?** (station 2): sliders for y = a(x − h)² + k, then for y = a sin bx + c, and an A-Level course with y = a f(b(x − h)) + k. The turning point can also be dragged. With a diagram and links to three chapters of the owner's maths notes.
- **Drone rings**, a game of five courses beside it: read the rings, set the numbers, and see the graph only when the drone flies it. Four flights a course.
- `src/stations/sims/sky/curves.ts` holds the equations and the courses. Captain Suri has a quest, Fly by equation, with a badge.
- Two trees of the field made room.

## Version 5, the ammonia plant

- An ammonia plant in the yard of the Chemistry works, past the pipe rack from the fractionating column: compressor, converter, cooler and tank, with beads that show the gas going round (`src/world/chem/ammonia.ts`).
- **How do you get the most ammonia out of a plant?** (station 18, at the control desk): iron, then pressure, then temperature, one change at a time. The screen draws ammonia against time for each run, the molecules in the converter, and the yield at equilibrium against pressure at three temperatures. The explanation has the O-Level reasons, and Kp, Le Chatelier's principle and ΔG for A-Level.
- **Run the ammonia plant**, a game of three shifts: set pressure and temperature for the most profit. In the second shift electricity is dear, in the third the iron is old. A graph shows equilibrium and what the converter really gives.
- `src/stations/sims/chem/haber.ts` holds the yields. They follow the formula of Larson and Dodge and are tested against published values.
- Mdm Siti has a quest, Three shifts at the plant, with a badge.

## Version 5, the carnival

- The Fun fair is 34 m wider to the west and has a **carnival** there: a paved square behind an arch, with strings of lamps, a popcorn cart, two more stalls, three prize stalls and a big wheel (`src/world/fair/carnival.ts`, `stalls.ts`, `bigwheel.ts`).
- The **big wheel** is a ride: twice round in 52 seconds, 22 m up from the cabin at the bottom to the one at the top. The chip on the screen shows the height and the push of the seat, 462 N at the top and 538 N at the bottom for a student who weighs 500 N.
- **Moved here from the Arrival plaza: the food stand**, its five benches (now `fair-ice`, `fair-fizz`, `fair-bottle`, `fair-burger` and `fair-bomb`, stations 4 to 8), Uncle Osman and his quest. The plaza is as it was before the stand came.
- **Is the prize wheel fair?** (station 9): spin a wheel once or fifty times and watch the share of wins settle near ¼, then play rounds of ten spins against the binomial distribution. This is the first station for probability, with an A-Level part.
- **Which stall is rigged?**, a game in three rounds: three wheels that look the same and claim the same chance, 30 tokens to test them, and one that cheats. The tokens left over are points. After each round the game says how often an honest wheel would do as badly.
- Uncle Osman has a second quest, One stall cheats, with a badge.
- `src/stations/chance.ts` holds the binomial distribution, with tests.

## Version 5, into space

- **Is there gravity in space?** (launch pad, station 8, beside a new spacesuit east of the rocket). The launch button really sends the student up: the count, the climb with the museum falling away below, the sky turning black, the empty stage left behind, and the float out of the capsule in a helmet with the Earth below. They let go of a ball that stays beside them, then move away from the Earth along a graph of its field and find where g is a quarter and one ninth. O-Level: field, field strength, W = mg, and why astronauts float. A-Level: F = GMm/r², g = GM/r² and circular orbits.
- **Put it in orbit**, a game in three rounds beside it, after the same launch (it can be skipped): the speed of a circle 1000 km up, two burns to the high ring, and the right moment to arrive above Singapore.
- Space is a set of its own 3 km over the pad (`src/world/rocket/space.ts`), built only when someone is about to fly. It uses the films' Earth and stars.
- The student's character has a new pose, `float` (`src/player/avatar/animate.ts`).
- Ms Farah has a quest, A satellite for Singapore, with a badge.

## Version 5, notes to read on, and past O-Level

- Fixed after the first look on a phone: the links lay over the explanation, because they shared a style with the arrows beside the row of buttons. They have a style of their own now and come last, under everything else.
- Every explanation ends with **For more, refer to**: links to the owner's notes on chermistry.com, in a new tab. The O-Level chapters follow from the station's syllabus entries, so a new station gets them by itself. About sixty stations also have A-Level notes or an interactive model (`src/stations/notes.ts`).
- The museum is no longer kept to the O-Level syllabuses. A station can have a part **Going further, to A-Level** (`further` in its data). The five stations of the food stand and the three of the dental corner have one: hydrogen bonds and lone pairs, Kc and a second equilibrium, the speed of molecules and real gases, gas volumes and percentage yield, ΔU and ΔH, solubility products and buffers, electrode potentials, biofilms.
- A diagram for each of these eight stations.
- Fixed: density is named under topic 5 of the Physics syllabus, not topic 2.

## Version 5, more games for the dental clinic

- Two more jobs, each with its stand at the front of the clinic (the stands now stand in three rows of two), and both also come up in the open clinic.
- **Deep cavity**: the decay goes down almost to the pulp. The fast drill opens the enamel; the slow bur takes the soft decay out and goes on into healthy tooth if it is not lifted. A cut through the tooth on the patient's card shows the enamel, the decay, the pulp and the bur, with the millimetres that are left. Drill through, and the pulp bleeds: it has to be covered with calcium cement before the tooth can be filled, and that costs 40 points (`src/world/body/dental/deep.ts`, `src/minigames/games/dental-clinic.cut.ts`).
- **Crown**: match the colour with three samples, grind the tooth until the green dye is gone and no further, scan the stump, put cement on, press the crown down, flick the extra cement off, and test the bite (`src/world/body/dental/stump.ts`).
- The pointer is followed down into a hole, so a tool works at the bottom of a deep one too (`sink` in `molar.ts`).
- Dr Amira has a second quest, Save the tooth, with a badge.

## Version 5, dangerous sea animals

- A tank of three windows with yellow lights against the east wall of the oceanarium's dark corner: box jellyfish that swim with their bells leading, a blue-ringed octopus that is brown until somebody comes close and then lights its rings, and a stonefish to find among stones (`src/world/aqua/danger-tank.ts`, bodies in `danger.ts`). The oceanarium now has twenty kinds of animals.
- Their pages also say what makes each one dangerous, how to stay safe, and where it has been met in Singapore. A board over the tank gives NParks' first aid for a jellyfish sting.
- Hana has a third quest, Look, do not touch, with a badge.

## Version 5, the food stand

- A stand with burgers and cola on the Arrival plaza, beside the way to the camp, with Uncle Osman, two tables and five benches in a row. These are the plaza's first stations.
- **Why does ice float on cola?** (hydrogen bonds, and water at 4 °C), **Why does cola fizz over when you add ice or salt?** (nucleation, and Le Chatelier's principle for the cap and the temperature), **What makes the pressure inside a cola bottle?** (particles, then pV = nRT), **What do a burger and a chemical equation have in common?** (limiting reactants and moles) and **How do we know how many calories are in a burger?** (a bomb calorimeter).
- A quest, Science on the side, with a badge.
- Fixed after the first try on a phone: a station's buttons and figures now follow the experiment when they change on the way (`src/ui/station.ts`). The burger station had stopped after the last burger, and the whitening and calorimeter stations had lost buttons or the task. The burger station's air wheel shows how far it is open, and says when to turn it back.
- Two palms, a tree and a bed of the plaza moved to make room.

## Version 5, the dental corner

- Three stations behind the dental clinic, reached under its sign: **Why is there fluoride in toothpaste?**, **Why do teeth turn yellow, and how does whitening work?** and **Is brushing enough, or do you need floss too?** (Body hall, stations 12 to 14). Dr Amira has a quest for them with a badge.
- `src/world/bench.ts` and `src/stations/bench.ts`: a bench for experiments with a table, moving parts, glass, and a screen on its board for what is too small to be seen. New stations can be built on it.
- The clinic's back screen has a way through, and Dr Amira stands beside it.

## Version 5, the scream meter

- **Scream meter**, a mini-game on the roller coaster (`src/minigames/games/scream-meter.ts`), with a post before the fence beside the way to the ramp and a place on the leaderboard. A countdown leads to each of the three drops, and the loudest half second of every drop gives its points. A scream at the wrong time costs a little.
- The microphone is asked for only when the student chooses it. How loud it is is worked out on the device, nothing is recorded, kept or sent, and the ride is silent while the microphone listens. Without one the student presses a button as the car tips over the edge, for up to half the points.
- Uncle Lim has a third quest. The coaster hands its ride to the game through `COASTER_RIG`.

## Version 5, stories by the campfire

- The storyteller's corner on the land side of the campfire (`src/world/beach/tales.ts`): a striped tent with a tarot table, and two painted wheels. Mei Lin tells the stories and has a quest with a badge.
- **Twelve animals and twelve signs** (`src/pages/zodiacs.ts`). The student sets a year from 1950 to 2050 and sees its animal, its element, the days on which that Chinese year began and ended, and how the animal did in the story of the race; or a day, and sees its sign, the story behind it, and the stars in front of which the Sun really stands.
- **Tarot table** (`src/pages/tarot.ts`): shuffle, turn three of 22 cards, mark from 0 to 5 how well they fit, and find out why they do. The deck was drawn for this beach. Nothing that is set or drawn on these pages is kept or sent.
- The Chinese font holds the characters of the new pages.

## After version 4

- The arrow keys turn and tilt the view, as a drag with the mouse does, and W, A, S and D walk. The mouse works as before, and so do Q and R. A game that has arrow keys of its own (the balloon's burner and vent, the parachute's lines) keeps them while it is played (`Input.taken`). "Invert look" in the settings turns the up and down arrows round as well.
- The welcome to a part of the museum is 30% smaller and stays for 4 seconds, one less than before. It comes up only the first time a student finds the part. On coming back, a small card with the part's name slides into the top left corner for 1.8 seconds, the list of quests moves down under it for as long, and the middle of the picture stays clear (`src/ui/arrival.ts`).
- The credits of every film end with the line "Brought to you by chermistry.com". A film builds its credits with `credits()` of the kit, which adds the line (`src/films/kit/words.ts`).
- A game that is still closed says which station opens it. The post of a game does not always stand beside that station ("Name that constellation" stands at the foot of the hill, beside the star signs, and opens with the station on top), so "Get the stamp at the station beside it first" sent students to the wrong one. Now the tag over the post reads "Stamp station 2 first", the note gives the station's number, its question and its part of the museum, and the ring of that station shines gold for a minute (`closedNote` in `src/game/rules.ts`, `call` in `src/stations/ring.ts`).

## Version 4

- Dome theatre, the seventeenth place: a round hall under a dome of white panels, with a red carpet, a ticket machine and a board of posters in front. The ticket machine shows the fixed times of the day's shows (`src/films/programme.ts`); the student touches a time and pulls the ticket out of the slot. In a seat they watch the film all round them and turn as they like, or change to the flat view. Jia Hao, the usher, has a quest for each film, and there is a badge for seeing all three.
- Three films, made for the dome. They are not videos: each is a set of scenes in three dimensions, cut to a spoken commentary with subtitles, and any second of it can be drawn from any side (`src/films`). "Aurora borealis" (how it forms, its colours, where to see it), "The last day of the dinosaurs" (the asteroid, the dark, the clue in the rock, and who lived on) and "The long walk" (human evolution, from the last ancestor shared with chimpanzees to us). The tools that record, score, check and draw them are in `dev/films`; `dev/films/video.mjs` makes a flat video file of a film.
- The museum's outer hedge is no longer drawn while the rest of the grounds is hidden.
- Deep sea dock: a thirteenth station, Sonar detection, at the west end of the dive platform's north arm. The student turns the sonar head with a hand wheel, pings, and watches the echo light up on a round screen as it comes back. A second ping shows whether the thing has moved. They work out the range from the echo time, turn the range ring to it and log a wreck, a shoal of fish and a whale. Dr Kavitha has a quest for it, and the badge for the dock's experiments now asks for all thirteen (whoever has it keeps it).
- The fittings inside the submarine's cabin are drawn only when the camera is on a side it can see in from, by the hatch or the bow window. From the platform's north arm this saves about 13 draw calls. They also stay out when the camera looks away from the cabin, and an exhibit on the dock is drawn only within 42 m of the camera, so every view on the platform is inside the budget of 150 draw calls.
- Flying field: the ground behind the hangar is a small airfield, with a mini helicopter on its pad, a hot air balloon on its launch circle, a briefing hut, a windsock and big rings on the grass to land on (`src/world/sky`).
- From the air the museum is drawn as one model of itself, in a wide land with a coast, fields, woods, a river, roads and a town, under fair-weather clouds (`src/world/aloft.ts`, `src/world/sky/land.ts`, `country.ts`). It is made only when a flight is about to start.
- The museum's model has a limit of its own (270 000 triangles at high quality, 105 000 at low), and trees more than 170 m away have plainer crowns, so every view from the air stays within the budget even when a hall is added.
- Skydive: the student climbs into the helicopter, pulls up its lever, looks round on the way to 1500 m and jumps out of the open door. During the fall a velocity–time graph and a force–time graph draw themselves beside the diver, whose two forces stand there as arrows with their values. They call "Terminal velocity!", pull the red handle at 500 m and steer to the rings with two brake handles. Opened too late, it is game over and the visit starts again at the entrance. After a safe landing they drag a marker along the graph and see the diver, the forces and a sentence for each of its five parts.
- Hot air balloon: the student holds the burner's lever overhead and pulls the red rope of the vent, first on a 30 m rope, then free, through four layers of wind to three kites and back to the field. Velocity, upthrust and total weight are drawn as they change, and a landing faster than 4 m/s is a crash.
- Station "What makes drag larger or smaller?" (`sky-drag`): four shapes are hung on a spring arm at the door of the flying helicopter and measured at 10, 20 and 30 m/s. It can be started at the pad or on board during the climb to a jump.
- Captain Suri, the pilot, with two quests, and the badges Skydiver and Balloonist.
- A mini-game can carry the student through the museum (`foot.carried`), and it says where on the screen they should stand (`foot.middle`), so that graphs and gauges never cover them, also on a phone.
- The README and the science list had counted the campus as six stations; with the seesaw it has seven.
- Sunset beach (place 19), a new part of the museum south of the Oceanarium. A boardwalk leads down to it from the dock's quay, a sandy walk behind the launch pad joins it to the Stargazers' camp, and the launch pad's bank can be crossed as before. The sand slopes into the sea and the student can wade out to a line of buoys, waist deep. Coconut palms, a beached sailing boat, deck chairs, a lifeguard's chair, crabs that run off, and granite boulders at both ends (`src/world/beach/`).
- The wind on the beach turns round with the clock. Flags, kites, palms, parasols and the campfire's smoke stream to the land by day and, more weakly, out to sea at night, and hang slack in between. They follow the same model as the station's tank (`src/world/beach/breeze.ts`).
- New station, "Why does the wind at the beach turn round at night?": swing the lamp for the Sun round a hoop of 24 hours, read the thermometers in the sand and in the water, follow the smoke with a smoke stick, and hang arrows on the pictures of the day and the night.
- The campfire, the choir's stage, Campfire choir, Aisyah and Mr Zain have moved from the camp to the beach. The station is now `beach-campfire`; a stamp earned as `camp-campfire` is carried over on the device and in the sign-in service (`carryOver` in `shared/progress.ts`). Mr Zain has a new quest, The wind turns round.
- Body hall: a dental clinic beside the giant's mouth, with a dentist's chair and a stand for each of four jobs: the X-ray check-up, scale and polish, a filling, and sealing the grooves (`src/world/body/dental/`). At a stand the student practises its job close up, with the tools in the hand: tartar cracks off piece by piece, decay is drilled out and the tooth is built up again in two layers, and every step says why it is done. There is no clock and nothing is scored.
- Open wide, a new game at the same place: the clinic is open for five minutes, the patients come one after the other, and the student chooses every tool. A question about the job follows each patient (`src/minigames/games/dental-clinic*.ts`). Dr Amira, the dentist, has a quest for the four jobs and the open clinic, with a badge.
- The "Mouth" sign outside the Body hall stands on the side of the eye now.
- Stargazers' camp: a ring of loungers round a low red lantern where the fire was, and seven stations. "Come back after dark" is now given by Dr Lin Wei.
- A review of all the new code and science, each finding checked by a second reviewer. No error was found in the physics, the answers, the units or the direction of an arrow. Put right after it:
  - The ticket machine's screen shows the times of all three films.
  - Tab moves from button to button in stations, games and films again; it opens the passport only while the student walks about. A flight can be finished with the keyboard alone, and leaving after a safe landing keeps the score.
  - On a touch screen Museum dash has its thumb stick again.
  - Standing on the beach no longer saves the progress on every frame, which kept a signed-in student's progress from being sent and the passport from being used there.
  - A film waits when the page is hidden or the device stops the sound, and its sound is started by the very tap that takes the seat, as phones ask. The controls have an "On 10 s" button.
  - What a quest may ask for later (films, rides, jobs, parts of the museum) is remembered (`seen` in the saved progress), so films count in any order and nobody is sent back to a place they know. The Explorer badge now waits for the last parts in the south and the east.
  - The balloon's burner stays lit while its button is held, a patient's raised hand no longer stops the keyboard for good, the sonar never says of the whale that it has not moved, and the buttons at the breeze tank and the drag station always lead on.
- After the owner's first trial on a phone:
  - The picture is drawn as finely as the device can manage, and finer still at a station, where there is a lot to read (`src/core/sharpness.ts`). It used to have fewer dots than the screen has.
  - Look closer: at every station two fingers, the mouse wheel or the new magnifier button enlarge the exhibit up to four times, and a drag moves the picture. Everything on the exhibit can still be handled meanwhile (`src/ui/closer.ts`).
  - On an upright phone the panel of a station takes less than half of the height, the exhibit stands in the middle of the part that stays free, and the picture shrinks just enough to show everything there is to take hold of. At the acupuncture station the point on the shin had been behind the panel. Where the buttons would take too much of a small screen, they stand in one row that slides sideways, with an arrow at the end where there is more (`src/ui/button-row.ts`).
  - The student runs with the thumb stick, or walks when it is only leaned on, and can jump while running. A tap far away is a run too. Every button now answers a second finger; browsers make a click only for the first.
  - The quest list folds away at a tap on its heading and stays so on this device; a dot on the heading says when a quest has moved on meanwhile. It names three quests at most, and the passport has them all.
  - The tongue mirror: some hosts, claude.ai among them, load the page again when the camera is allowed. The game now comes straight back to the mirror, or to the morning class. And the boards and signs of the museum, 1.5 GB of pictures, are painted only when they are about to be seen, so a phone is far less likely to run out of memory (`src/core/painted.ts`). They are painted a little in each frame: a board that comes into view before it is done stays plain for a moment, and the game does not stop for it. While a camera is on, only what is in view stays in memory.
  - Tongue diagnosis has a stand of its own at the front door of the Chinese medicine hall, with six drawn tongues and a round mirror with lamps. It had been a plain challenge post on the porch, under the name Tongue reader.
  - Whoever walked down the Oceanarium's whale tunnel was put into the floor of the launch pad, 56 m away: the gate of the gantry's lift had no limit on that side (`src/world/rocket/lift.model.ts`). Feet stay on the ground on every slope, and nobody creeps downhill while standing still.
  - Digestive defender: the mouth and the stomach run at 1.6 times their speed.
  - Skydive and hot air balloon: the look back is one calm page. The graphs have most of the height, each number stands in one place only, two arrows lead from part to part of the dive, and the points have moved to the result card, which lists what each was for. A note that comes as a game ends waits until that card is gone.
  - Shaders never take the power of a number below zero, which has no value on many graphics cards: it left black dots with a white blot round them, on faces in the films above all.
  - An open door shows what is really inside, from as far off as anything can be made out through it (60 m). The inside of a hall used to be drawn only once the student was close, so the Chemistry works, the Dome theatre, the Oceanarium and the Light and sound hall looked empty from a distance (`opensTo` in `src/world/sight.ts`). The rails, signs and people of the Deep sea dock and the Mangrove boardwalk are drawn from farther off too.
  - Main building: a sign with theatre lights over the hall of honours says who brings the centre to its visitors, with the owner's logo. The view lifts to it by itself as the student walks up to the boards.
  - The cards and pages of all 21 games were looked at on a phone's screen: the start cards fit without scrolling, the burette and the flask of End point fill the picture, Quick catch shows its ruler and hand at the low setting too, and the first words of the deep dive have a ground of their own. Pop-ups come two at a time on a phone, and wait while a page or a game's card is open, and on a small screen also while the student works at a station.
  - Fingers and buttons: a finger that lands on an exhibit waits a moment before it takes hold, so two fingers can enlarge the picture without working the exhibit, and a part that is let go because a second finger came, or because the station ended, sets nothing off (`src/core/input.ts`, `src/stations/hands.ts`). A button that is held down repeats, and one short press is one step (`holdToStep` in `src/ui/dom.ts`).
  - The key L folds and opens the quest list. The big banners for a badge, a quest or a new hall wait while a station, a game or a page is open.
  - Small phones, also held sideways: the graphs of the look back, the pages of the stars, the chemists, the tongue mirror and the deep dive, and the lessons of the herb wall fit a screen of 360 × 640. With the phone held sideways the look back shows the graphs, the figures and the words of each part at once, and the meridian chart has its seven tabs in one row, so that the figure below them stays large. At End point the name on the small bottle no longer covers the one behind it.
  - Seen from afar: what stands inside the Chinese medicine hall can be seen through its lattice from any distance, the sign over the hall of honours shines out through the open doors, the laboratory's floor and the letters over the Dome theatre's doors are there from any distance, and the way in to the Oceanarium has no dark flash. Out of the Oceanarium's front door one now sees the sky, where it had been black (`door` in `Atmosphere`, `src/world/campus/base/sky.ts`).
  - A jump inside the lift of the gantry no longer leaves the student behind, the whale tunnel is smooth to walk down at any frame rate, and a slow finger can look away from what the museum shows.
  - The camera never goes through a wall behind the student. With the back close to a wall it had stood in the next room or outside, where a hall draws other things: the Oceanarium's front door looked dark from its reef window. It now stops in front of the wall, and the student is left out of the picture while it is that near (`src/player/controller.ts`).
  - Pop-ups keep clear of a hall's welcome sign too, and the page of the star game fits an upright phone also with large text.
  - The ground, stone and wood of each part are painted a few rows at a time as the student comes near, so that walking does not stop for them (`paintSoon` in `src/core/painted.ts`). No board is painted only because its shadow falls into the picture.
  - An answer can be typed with its thousands set apart, as the stations print them: 12 000 and 12,000 are both read as twelve thousand (`readNumber` in `src/stations/types.ts`). Before, the first was refused and the second marked wrong.
  - With reduced motion switched on, a station's picture moves clear of its panel on a phone held sideways, as it does without.
  - Three more checks for the developer: `dev/phone-stations.mjs` opens every station on a phone's screen, `dev/phone-games.mjs` every game and page, and `dev/moved-check.mjs` finds rules that move a student who is somewhere else.
  - Two browser tests put right: the test of the welcome sign has the page itself keep note of every welcome, so that a slow machine cannot look too late (`tests/e2e/arrival.spec.ts`), and the sign-in test knows that the saved progress now has the list `seen` (`tests/e2e/account.spec.ts`).

## Version 3, second round (3.1.0, 24 December 2026)

- One numbering for the sixteen places, kept in `src/world/campus/order.ts`: the Arrival plaza is 1 and the main building 2. The map, the plans on the boards and the banners in the main building all take their numbers from it.
- The main building stands straight ahead of the tram stop, at the end of an avenue of flags. Its back doors open on a court and a walk to the campus; where it used to stand, a broad walk leads north from the centre square to the concourse. The hotel and the camp lie beside the plaza as before.
- The whole museum can be walked: the unseen walls and hedges between the parts are gone, and so are the closed lawns, the bank round the launch pad and the field under the roller coaster. Only the outer edge is closed, with a hedge, a fence, a rail or the water to show it (`src/world/edges.ts`, `src/world/campus/base/rim.ts`).
- Three short ways between neighbours: a tunnel from the plaza's side into the launch pad, a side door in the hangar, and a footbridge from the mangrove boardwalk to the Body hall. The low fences that are left at the rides can be jumped over.
- The map of the whole museum is larger, with a number on every part and the names beside it as a list to choose from.
- The names that float over places and stations are left out while a building or a wall stands in front of them (`shutOff` in `src/world/sight.ts`).
- Seesaw: the student can sit on the beam and be one of the loads. They type their mass, the station works out the weight (mass × 10 N/kg), and they move themselves and one or two 250 N sandbags by hand until the beam is level. The number stays in the station: it is not saved, sent or shown to others.
- Digestive defender, a new game at the giant's mouth: a car with a sprayer runs in over the tongue and rides down the alimentary canal with a meal. In the mouth, the stomach and the small intestine the food comes in five lanes, and the student sprays each piece with the enzyme that digests it. The first food in a lane blocks the ones behind it, and what is left undigested goes on to the next stage. The points of the three stages together count on the leaderboard (`src/world/body/gut/`, `src/minigames/games/digestive-defender*.ts`). Nurse Hui Min has a new quest for it.
- Tongue mirror: the result stays when the student looks at another tab, and the meaning of each finding, in the tradition and to doctors, stands beside it. It is wiped when the page closes.
- Body hall: the giant's tongue sinks as the student comes up to it. They step up on to its tip and walk in along its top, and it rises again when nobody is near (`src/world/body/tongue.ts`). The lips, teeth, cheeks and roof of the mouth are new and solid, and so are the giant's arms.
- Body hall: every board stands clear of the tubes, ribs and walls. The camera of a student outside stays outside the skin, and no gap opens at the heart's edge when it beats.
- A wall's top edge touched in a jump no longer counts as ground to jump from again, in every hall.
- The number of a place on a plan moves aside for the mark that shows where the reader is, and the names under the plan in the square are all of one size.
- No more words that are cut off, pressed together or run into each other on boards, signs and screens, starting with the pond's food chain. `dev/board-text-check.mjs` looks at every painted text in the museum and lists the faults.
- Characters move like people (`src/player/avatar/gait.ts`, `animate.ts`): in a walk the foot lands on the heel, stays where it is on the ground, rolls and leaves by the ball, while the hips and shoulders turn against each other and the arms swing loosely. A jog and a run have a push-off, a flight and a proper knee lift. They lean into a start, a stop and a bend, step round when they turn on the spot, bend their knees for a landing, follow a slope with their feet, and shift their weight when they stand. Shoes bend at the ball, hands have fingers, and coats and skirts follow the legs.
- The student sets off at a walk, which becomes an easy jog on a longer way; Shift is a run. Speed and direction change with a little momentum. A walk to a spot that was tapped goes round a thing that stands in the way.
- The generator's view shows its whole meter and the lamp's name.
- From outside the campus the lawn and the herb garden are drawn with fewer blades and leaves, and at the low setting distant buildings are simpler, so that every view stays within its limits.

## Version 3 (3.0.0, 24 December 2026)

- Jumping: the space bar always jumps. It used to press the last button clicked (the map, the menu) again instead.
- The view turns all the way round and right up to the sky, by dragging or with Q and R, and the camera goes further back, so that the whole rocket can be seen.
- Everybody makes their character the first time they go in. The designer is no longer on the start screen or in the menu.
- Day and night (`src/game/clock.ts`, `src/world/daylight.ts`): a clock runs at a minute a second while the student walks about. The Sun, the full Moon and 1198 real stars move across the sky as they do over Singapore on 23 December; it gets dark at 7 pm, and lamp-posts and windows light up. A station can open at night only (`hours: 'night'`). The clock's panel lets the afternoon pass.
- Bedtime: a hall can offer beds (`host.sleep()`). A student who is still up at midnight falls asleep where they stand and wakes up late in the hotel.
- New ground: the Arrival plaza, where a visit now begins, the main building as a hall of its own, the Oceanarium, the Infinity Hotel and the Stargazers' camp, each an open yard until it is built.
- Pages (`src/pages`): what cannot be handled in the 3D world, such as a chart or a two-dimensional activity, opens over it from one file. A mini-game can be played on one.
- A character can come running to the student with something to say (`host.fetch`).
- The deep dive: at the start of the pier a student takes a small submarine down, in two dimensions, through three zones and past nineteen animals that show only in the lamp. The hull is built for 2000 m: deeper, it creaks and bends inwards, a fish is caught in the bent rail, and at 2600 m it implodes, the game is over and the visit starts again at the gate. Bring the caught fish up and its swim bladder bursts; Dr Kavitha comes running and shows why (`p₁V₁ = p₂V₂`). Two more games on the dock: Find the seabed and Hold the depth.
- Chemistry works: four separation stations on the laboratory's island benches, set up and worked by hand: filtration and evaporation (the paper is folded, the mixture poured down a rod), simple distillation, fractional distillation of ethanol and water, and the separating funnel. Shared glassware for the benches in `src/world/chem/glassware.ts`.
- The Body hall is a giant human body lying on the lawn, with two ways in and no building. The mouth leads to the throat, where the epiglottis is swung over the windpipe: from there down the oesophagus to the stomach, both intestines and out, or down the windpipe to the lungs and with the blood to the heart. A round door in the side opens on the heart. The skin opens while the student is inside. The hall's eight stations have moved to the organs they are about, and the cell nucleus stands in the garden.
- The Infinity Hotel: a lobby whose corridor of numbered doors never ends, a bed for the night in the student's own room, and two stations, Hilbert's hotel (mathematics) and three mattresses with the pressure under a sleeper.
- Arrival plaza: a visit begins at the tram stop, in front of a lit arch and a welcome kiosk. A sundial shows the hour of the game, and a mural compares sizes from the atom to the Sun.
- The main building can be entered, front and back: an atrium under a glass dome with a pendulum that is a station, a hall of honours for badges and stamps, a mirror that opens the character designer, a model of the site that opens the map, and six portraits.
- Light and sound hall: the prism, the string and the ripple tank. Power station: the wind turbine, half-life with coins and dice, and the greenhouse effect.
- Four more games: Moon landing (Launch pad), Beam maze (Light and sound hall), Keep the lights on (Power station) and Museum dash, a run through eighteen gates round the campus.
- Mangrove: mudskippers, crabs, otters, a monitor lizard, a kingfisher, a heron, an archerfish, a pit viper and a horseshoe crab live along the boardwalk, with a photography game from the hide. Three new stations on adaptation: roots that breathe in mud, trees that live in salt water, a fish that walks on land. The words on the osmosis bench no longer overlap.
- Chinese medicine hall: acupuncture points are found by pressing the body itself; a chart of 24 points, a wall of sixteen herb drawers, a scroll on the four ways of examining a patient, a pulse station, a station that rolls a moxa stick, and a tongue check that works from a drawing or the camera without sending or keeping anything.
- Herb garden: nine pots of kitchen herbs, from basil to butterfly pea, and a herb book that opens at them.
- The name over the way into a part is as wide as its words.
- Lighter to draw: the campus is sent to the graphics card in tiles, so that only what is in view costs anything; the giant and its cell nucleus have coarser copies for far views; and all station rings together are four draw calls.
- The Oceanarium: a reef tank, a tunnel under sharks and rays, a hall of whales and a night corner of jellies, with a page for each of the seventeen animals and four posters, on shark fin soup, overfishing, coral reefs and plastic. The water keeper's quest goes behind the reef tank to three stations in the life-support room: clear the water (sand, carbon and living filter), hold its pH through the night, and put back the minerals.
- The Stargazers' camp: eight stations that open after dark. Round the campfire, conduction, convection and radiation and the science of singing together, with Campfire choir; on the star hill, a telescope to swing across the real sky of Singapore, an orrery to crank, a cloud of gas to squeeze into a star, a sheet of space to stretch, a galaxy to hold together with dark matter, and a zodiac that asks what star signs are worth. Name that constellation is played with real stars.
- The Infinity Hotel's rooms have things to work: a television whose colours the student mixes from red, green and blue, a fridge whose pump is cranked by hand and which warms the kitchen when its door is left open, and a washing machine to dose and to spin.
- Chemistry works, the rest of the laboratory: paper and thin-layer chromatography, sublimation, metals with acids and with each other's ions, the electrolysis of salt water, and flame tests, each set up by hand. Eight chemists on the walls, each with a page, with posters of apparatus, molecules, hazard symbols, ion colours and particles. A game, End point: four titrations against the clock.
- Body hall: the folded wall of the small intestine, the air sacs, and a giant eye to focus. Two games: Blood run, a ride in a red blood cell that starts at the heart's own pump, sees the blood vessels from the inside, shows on a map where in the body it is and has oxygen, food and waste to carry; and Keep the beat, in which the student squeezes the heart in time at rest and in a sprint.
- Lighter still on phones: at low quality the trees, hedges and far buildings have fewer faces, and the laboratory's inside is drawn only from near its doors. At every quality the organs' walls are drawn in tiles, the moving parts of the laboratory only from near it, and over the fence of a court only what can be made out from there. The trees of the camp are left out when they are behind the camera.
- Phones held upright show the hint of a station as well as its buttons. On a phone held sideways the figures and buttons of a station stand beside the exhibit instead of over it, and the camera steps back, so that the whole exhibit can be seen and handled.
- Corrections from the science reviews of every new part. The average speed at the end of Museum dash leaves out the penalties, and the second prism says so when some of the colours miss it.
- Pop-up notes move below a wide banner instead of covering its words.

## Version 2 (2.0.0, 23 December 2026)

- Chinese medicine hall: the roof fades away as soon as the student steps in between the columns of the porch, with the name board, the lanterns and the front beams, so that the inside can be seen from the camera outside. It comes back when they walk out, and in a station's own view, where the camera is under it (`src/world/lid.ts`, `src/world/tcm/roof.ts`). It costs nothing while it is on, and its shadow stays, so the light in the hall does not change.
- A station's name no longer disappears when the student reaches it: it stands over the "Start the station" button as a caption, with the station's number, and a tick once it is complete.
- Coming into a part of the museum: its name goes up across the screen in the part's own colour, letter by letter, with a gold tick that is drawn in, a chord, and how many of the ten parts have been found. Coming back gives a shorter welcome. The parts visited are kept with the progress (`halls`), and the tag over the way into a visited part says so.
- Name tags that would lie over one another: only the nearest is shown (`src/ui/declutter.ts`).
- The beam over a station's ring goes out when the student or the camera is in it, so it no longer veils the exhibit. A quest marker right in front of the camera thins out.
- The camera stays under the roof of the Chemistry works' laboratory and of the Body hall's upper floor, and inside the walk-through gut, where it used to rise through and hide the student.
- Tuina station: a blue shape no longer covers the opening card (an arrow drawn before it had been given a size).
- The menu says which version is running.

## Version 1 (1.0.0, 23 December 2026)

- One connected museum: the three gateways are gone and the campus opens straight onto the grounds of the Aviation hangar, the Launch pad and the Deep sea dock. One world (`src/world/museum.ts`), one collision mesh, no portals or scene swaps; each hall hides its inside when it is out of sight.
- Stations register themselves by file: data in `src/stations/data/<hall>/`, simulation in `src/stations/sims/<hall>/`, exhibit in `src/world/exhibits/<hall>/`, each exhibit standing at an anchor in its hall's layout.
- Hands-on toolkit (`src/stations/hands.ts`): grab, drag, turn a crank or wheel, tap; shared force arrows; exhibit sounds and continuous tones.
- New station: the hand generator on the forecourt (turn the handle, light the lamp). Not in the brief: for the owner's check.
- Deep sea dock: a pier, a dive platform and a submarine whose cabin the student walks into. The dive is seen through the bow window with the depth always on screen: sunlit reef at 15 m, twilight at 200 m, midnight at 1000 m and the vent field at 2000 m. First stations: depth gauge (winch a probe down), ballast (flood valve and blow lever) and fading light (colour tiles outside the window).
- Launch pad: a rocket on its table in a banked bowl, a gantry with a lift the student rides, the access arm and the crew capsule, and a viewing deck. First stations: lift-off (the thrust lever flies the real rocket), weigh yourself (carry a 5 kg mass between Earth, Moon and Mars bays) and space radio (pump the air out of a bell jar).
- Garden and playground: butterfly pea, pandan and the pond in the garden; the swing and the hot bench in the playground. The swing in the playground is now the exhibit itself.
- Passport grouped by part of the museum, a map of the whole museum with a close-up level, and a station help line that follows the student's progress.
- Far rings, characters and small exhibit parts are no longer drawn, to keep the frame within its budget as stations are added.
- Aviation hangar: a hangar with a jet the student boards by the airstairs; stations stand along the cabin aisle and on the hangar floor. Stations so far: window hole, foggy windows, popping ears, oxygen masks, seatbelt, wing fuel, alloy, jet engine and jet fuel.
- Launch pad: all seven stations (added exhaust, fuel tanks, heat shield at the top of the gantry, and solar panels with a fuel cell).
- Deep sea dock: hull, sonar and the vent in the submarine; warming, coral and shells on the dock veranda.
- Six more grounds north of the campus, joined by a concourse and an avenue: Power station, Body hall, Chemistry works, Light and sound hall, Fun fair and Mangrove boardwalk. Each is an open yard until its hall is built.
- Aviation hangar: all nine stations (added wing fuel, alloy and jet fuel). Deep sea dock: all twelve (added diver's air, seagrass and the deep sea food chain). Every station of the first three halls and the campus is now built: 35 in all.
- Quests for every station of the hangar, the launch pad and the dock, a badge for completing each of them, and a quest from Kai that leads north to the six new parts.
- Station readings no longer force capitals, which had turned units and symbols such as kPa into KPA.
- Second independent science review, of the 19 stations added to the hangar, launch pad and dock since the first: no wrong answers, arrows or headline numbers; 1 minor error and 15 smaller points fixed (among them: water forms in incomplete combustion too, the shells meter's "neutral" band, marine snow in the food chain, liquids drawn as liquids, the heat shield's readings marked as a model).
- Power station, Body hall and Chemistry works: first versions of the halls and their first stations.
- The student's character can sit on a ride and raise both arms (`player.seat`, `player.armsUp`), and a ride can report itself to the quests (`host.did`).
- During a station the student's character is hidden when it stands between the camera and the exhibit, and the hint rings go out once the goal is met. The station panel's help line, readings and buttons refresh as the experiment changes.
- Fun fair: a roller coaster and a drop tower the student boards and watches their own character ride (nothing to operate; a board fills in with the ride's figures afterwards), and three hands-on stalls: the drop timer, the stopping track and the high striker. Uncle Lim's two quests and the Fairground tester badge.
- Deep sea dock: the diver's swim off the dive platform (to about 18 m, with depth and pressure on screen), and a last quest, "A dive on the reef", with the Reef diver badge. A hall can now list things other than stations for a quest to count (`visits` in its file under `src/game/halls`).
- Body hall: the reflex ruler and the Punnett square.
- Power station and Light and sound hall: fixes from an independent science review of their first six stations.
- What a wall hides is not drawn (`src/world/sight.ts`): from inside a closed hall only what its doorway shows, and from outside nothing that stands wholly behind one. A hall declares its closed buildings as `solids`.
- A part of the museum more than about 34 m away is drawn as one mesh baked from its walls, roofs and paving (`src/world/far.ts`), instead of one draw call for each material. Name plates, glowing and moving things are left as they are.
- Characters that are off screen are neither drawn nor animated; shadows are cast only by what is near the student. At low quality distant halls, characters and the Body hall's big models come on nearer to.
- `SCIENCE-CHECK.md`: for the owner's end check, every invented number, model and departure from the brief, station by station.
- More stations in the new halls. Body hall: enzymes, the exercise bike and the dialysis machine. Chemistry works: ion tests, gas tests, rates of reaction and electroplating. Mangrove boardwalk: the carbon table and the distillation set. Light and sound hall: refraction, optical fibre and the sound scope. Power station: the circuit wall, the plug and fuse, and radiation.
- New quests in the Body hall, the Chemistry works and the Mangrove boardwalk, with badges for completing the Body hall and the Chemistry works.
- A ride or a dive taken before its quest is offered now counts towards that quest.
- Check questions: the options stand in a fixed, shuffled order, so the right answer is no longer mostly the first (`src/stations/order.ts`).
- Third independent science review, of the fun fair, the dive, the Body hall, the Chemistry works and the Mangrove boardwalk: findings applied and logged in `SCIENCE-CHECK.md`.
- Station diagrams: 24 labels that ran off the picture or into each other fixed, found with a new check (`node dev/diagram-audit.mjs`).
- Chinese medicine hall (中医馆): a separate shophouse-style building beside the herb garden, with a court in front of it. Four new stations: tuina (pressure on a practice bag), acupuncture (find points on a bronze figure, then run a fair test), herbs (steelyard, clay pot and strainer) and Baduanjin (a tilting board for stability). Two new characters, three quests and two badges.
- Morning class: a new mini-game on the court. The student joins an exercise class and follows the eight movements of the Baduanjin (八段锦) in front of their camera; the closer they follow, the more points each movement earns. The camera's picture is worked on inside the page and never leaves the device. Without a camera the class is joined by hand, for up to half the points.
- Chinese characters are drawn in a small built-in font that holds only the characters the museum uses (`tools/zh-font.py`).
- Drawing costs: over a fence or through a lattice, exhibits and halls are drawn as one mesh each; characters in the class are drawn only when they are in the picture.
- Fifth independent science review, of the Chinese medicine hall and its class: no wrong answers, numbers or characters; one hint that contradicted its exhibit and about fifteen points of wording fixed.

## 0.2.0: class sign-in, leaderboards and phones (22 December 2026)

- Sign-in with a class code, a generated nickname and a four-digit PIN, or play as a guest. No names, email addresses or other personal data are asked for, stored or sent. PINs are kept only as salted hashes; five wrong tries bring a 60 second wait.
- Saves follow the player: stamps, quests, XP, badges, mini-game bests and the character's look merge across devices, so nothing earned anywhere is lost. XP and badges are worked out again by the service, and impossible scores are dropped.
- A small sign-in service in `api/` (Cloudflare Workers with D1, or `npm run api` on one computer). Where no service is set up, as in the offline file, classes live on that one device. If the service cannot be reached, guests can still play.
- Teacher page behind one passphrase: make a class, see its players, reset a PIN, remove a player, delete a class.
- First mini-game, Balance rush: balance as many beams as you can in 90 seconds at the playground seesaw, with bronze, silver and gold medals and a personal best.
- Leaderboards for each mini-game and for total XP, limited to the player's own class and showing nicknames only. A leaderboard screen stands on the forecourt. Guests see their personal bests.
- Phones and tablets: layouts for upright and sideways phones, safe areas, 44 px touch targets, no page bounce or zoom, a reload card if the 3D picture is lost. The gateway arches no longer hide the player.
- Tests: 107 unit tests and 13 end-to-end tests (26 runs across desktop and touch-tablet Chromium), including sign-in from a fresh browser, the fields each request carries, and guest mode with the service blocked.

Performance, worst case over eight viewpoints at 1280 x 720: high 81 draw calls and 421 000 triangles, low 48 and 167 000.

Not tested: a real phone, tablet or school laptop, Safari, and a real Cloudflare deployment.

## 0.1.0: first playable slice (22 December 2026)

One corner of the campus, playable end to end.

- Project set up: Vite, TypeScript, three.js, three-mesh-bvh, zod, Vitest, Playwright, ESLint. Hosted build in `dist/`, offline single file in `dist-single/`.
- Renderer with the HDR, bloom and tone-mapping pipeline from the stylised realism previews, and low, medium and high presets. Auto picks a preset from the graphics chip and steps down if frames stay slow.
- Third-person player with capsule collision against a bounds tree, a follow camera that shortens when something is in the way, keyboard and mouse, touch joystick, and click or tap to walk.
- Campus in stylised realism: entrance building and forecourt with a reflecting pool and map totem, paths, hedges, rain trees and palms, the herb garden (five herb beds, pergola, potting corner), the playground (seesaw, swings, slide, sandpit) and three hall gateways that read "Opening soon". A plain-blocks version of the same layout stays for tests.
- One rigged character shared by the student and the centre's staff: skin tones, hair, headwear (cap, headscarf, turban, sun hat), glasses, outfits and colours, with idle, walk, run, jump, talk and wave. A designer panel changes the look at any time.
- Seesaw station end to end: ring, question, pushing the 300 N crate along the beam in the world (drag, buttons or keys), explanation with a diagram, two checks, passport stamp and XP.
- Quests (Find your balance, Grand tour, Herb hunt), XP, level titles and badges, with progress saved in the browser. No personal data is asked for or stored.
- Interface: start screen, HUD with quest tracker, dialogue, station panels, passport, map, settings (graphics, look sensitivity, text size, reduced motion, volume), help, F3 performance readout, synthesised sounds.
- Tests: 39 unit tests (formulas, station data against the schema, quest, XP and badge rules, progress store) and 8 end-to-end tests that play the slice in Chromium at desktop and touch-tablet sizes.

### Performance record

Worst case over eight viewpoints at 1280 x 720 (`node dev/measure.mjs`). Counts include the shadow pass and post-processing.

| Preset | Draw calls | Triangles | Brief's limit |
| --- | --- | --- | --- |
| High | 81 | 415 000 | 150 calls, 500 000 triangles |
| Medium | 81 | 348 000 | |
| Low | 48 | 164 000 | 200 000 triangles |

The offline single file is about 1 MB (first-load limit in the brief: 8 MB). Frame rates have not been measured on real hardware yet: the build machine renders in software.

### Not done yet

- WebKit (Safari, iPad) has not been run: only Chromium was available.
- No test on a real school laptop, iPad or phone.
- The station's wording and numbers follow the draft in section 17 of the brief and wait for the owner's check.
- Class login, leaderboards, mini-games and the three halls.
- Light and sound hall: the spectrum bench, its last station (carry a blackened thermometer past the red and a fluorescent card past the violet, then hang seven objects on the parts of the electromagnetic spectrum they use). Power station: the electromagnet, its last station. Every station of all ten parts is now built: 72 in all.
- Quests and badges that take in every station of the Light and sound hall and the Power station. Wall plates of a hall now share a texture that grows as they are added, so none is left blank.
- Fourth independent science review, of the sixteen stations added since the third: no marked answer was wrong; three errors fixed (a hint said that a radiotherapy machine does not use X-rays, though many do; the plating bench with its leads reversed did not say that the copper goes to the strip, and said that nothing happens to steel in copper(II) sulfate with no current) and about twenty smaller points of wording and safety, among them goggles on every wet bench and a warning about looking along a laser.
- Several benches are framed so that the title no longer covers their boards, and the carbon table no longer stands in a post.
- README rewritten for the whole museum.
- Two more mini-games, each worked by hand on its exhibit, with its own challenge post, medals and leaderboard. Lamp striker at the high striker: raise a mallet of 4 to 10 kg so that mgh of the head just sends the puck to a lit lamp, as many lamps as possible in 90 seconds. Quick catch at the reflex ruler: catch six rulers, 100 points each less 1 for every centimetre fallen; too soon, a guess or a miss scores nothing. The mini-game panel now draws whatever controls, clock and rounds a game declares.
