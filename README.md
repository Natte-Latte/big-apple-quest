# Big Apple Taxi

A 2D idle game about running a New York taxi company. Play it here: https://natte-latte.github.io/big-apple-quest/

- Buy cabs and cab slots, and open service in 11 areas of the city
- Every cab takes one order at a time and is paid in a lump when the trip is done
- Watch any cab drive to its pickup and drop-off, live in traffic
- Orders keep coming while the game is closed, and progress saves on your device
- Go underground and the city gives way to the whole subway: 450 real stations on 26 lines
- Open lines, buy trains and make them longer, then ride along with any train
- Drive any of your cabs yourself
- New York at its real size: all five boroughs, true coastlines and neighborhoods, 23 bridges
- No two blocks alike: slanting avenues, triangles, L shapes, plazas, markets, courts and building sites
- Streets full of life: cyclists, food couriers, trash bags, litter, pigeons and rats
- Zoom out from one street corner to the whole city
- Pick people up, get them there quickly and smoothly, and earn fares and tips
- Seven kinds of cab, each faster and earning more than the last
- Obey the traffic laws, or lose the police before they arrest you
- Take the ferry to the Statue of Liberty with your taxi on board
- Day and night, rain, traffic, radio stations and 40 hidden golden apples

Drag anywhere to drive on a phone. On a keyboard, use the arrow keys or WASD,
Space to drift, Shift to boost, H for the horn, E for the ferry and M for the map.

Everything is drawn in code, with no image files or libraries. Open `index.html` to run it.

| File | What it does |
| --- | --- |
| `art.js`, `sprites.js`, `buildings.js` | Drawing tools, landmarks and buildings |
| `nyc.js` | Real coastlines and neighborhoods, packed small |
| `map.js` | Streets, bridges, landmarks and routes |
| `city.js` | The zoomed-out city and the maps |
| `cars.js` | Vehicles, taxis for sale and paint |
| `world.js` | The city, block by block |
| `street.js` | Trash, open lots, cyclists and rats |
| `game.js` | Driving, passengers, traffic and the ferry |
| `police.js` | Traffic laws, chases and arrests |
| `idle.js` | The company: cabs, slots, areas and upgrades |
| `orders.js` | Cab orders, their routes, and watching a cab work |
| `subway-data.js` | Every subway station and line, packed small |
| `subway.js` | The subway: tracks, stations, trains and the train shop |
| `ui.js` | Menus, touch controls and sound |

Coastlines and neighborhoods come from New York City open data (borough boundaries and
2020 neighborhood areas). Subway stations are at their real
places, from the open station list in [MTAPI](https://github.com/jonthornton/MTAPI), with the middle of the map drawn larger. Streets are made up, but the big avenues run close to where they really do.

The earlier role-playing game, Big Apple Quest, is in this repository's history.
