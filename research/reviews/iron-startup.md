# Parallel casting of the bridge ironwork

The district builder previously waited for every triangle of the rail, web and simplified reflection. The ironwork depends on the survey, its own exposure bake and a deterministic construction order. It does not consume the shared random sequence or placement queue. It can therefore start in one module worker alongside the texture requests. The sky bake and CPU geometry tests use the synchronous builder.

The main thread reserves one geometry per layer and shares each between the two banks in the original order. The worker transfers the typed views and their backing buffers. Some views end before their allocations do. The main thread attaches them before lighting, culling, shadow or reflection work. Worker failure stops the launch. The measured **iron wait** is the remaining join and attachment time after building the district. It does not measure the time spent computing in parallel.

## Local evidence

Three alternating ABBA cycles, six fresh Chrome pages per version, 1440 × 900 at DPR 1 looking along the deck. Each cell gives median and maximum in ms. Assembly includes assets, setup, city, street and the join. Page time runs from navigation to first frame submission, which precedes display. Runs used local servers. The development server and an optimized build have different latency profiles.

| Measurement | Production serial | Production worker | Development serial | Development worker |
| --- | ---: | ---: | ---: | ---: |
| Bridge on main thread | 29.6 / 31.8 | 4.9 / 5.6 | 32.3 / 35.3 | 5.4 / 8.2 |
| City | 113.3 / 120.9 | 88.5 / 98.9 | 119.1 / 123.1 | 102.1 / 111.0 |
| Iron wait | — | 0.8 / 0.9 | — | 1.0 / 1.1 |
| Assembly | 428.6 / 451.3 | 409.4 / 419.3 | 435.7 / 442.7 | 420.3 / 450.6 |
| Page | 1057.8 / 1083.5 | 1010.0 / 1032.9 | 1142.3 / 1262.2 | 1121.7 / 1246.2 |

The production city sample cleared 100 ms. Development still missed it and its slowest assembly took longer. The added worker cost roughly 45 kB net at gzip level 9 after the main bundle shrank. A cold network or a CPU with fewer cores may reverse the gain. The sample is small and confounds navigation, shader compilation and other work. No steady-state frame improvement is claimed.

A separate exact offline packing trial grouped each component by byte significance and delta-encoded position bits and indices. It added 523 kB net, or 320 kB if normals were computed again from the decoded triangles. At 100 Mbit/s this alone would cost 42 or 26 ms of unoverlapped transfer. The retained implementation avoids that additional geometry download.

With Chrome network emulation at 4 MB/s down, 0.5 MB/s up and 60 ms latency, two further ABBA cycles gave city medians of 115.2 and 98.0 ms. Worker fetch took 248.2 ms and the join stayed under 0.1 ms. Assembly rose from 3632.0 to 3663.1 ms. Navigation to first submission rose from 4627.2 to 4639.1 ms. That 12 ms difference is within the dispersion of these runs. The added request competes with other assets on a slow first load. Recheck on a mobile connection before adding more workers.

## Recheck

```sh
node tests/ironWorker.mjs
node tools/iron.mjs --check
npm run bench:construction
npm run build
node tests/ironWorker.mjs --built
```

The first test compares every live byte in all three layers, including access values and packed normals, and checks the view layouts and reserved geometry identities. The built test exercises the actual worker URL below the repository path, repeat navigation with a simulated ten-minute cache and explicit worker load failure. Cache headers here are test inputs. They do not measure an actual visitor's network.
