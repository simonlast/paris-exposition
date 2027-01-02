# 2027-01-02: every step to a click is short

A click finds its way a little with each picture, but three parts still ran in one go: straightening the corners of a way that was found, the look along doorways nearby, and the search along the quay. In a cloud container the worst was 169 ms from the gate to the avenue and 193 ms into the court. All three pause now, and the longest step there is 5 ms. Only a single look along a very long line is left.

The test of this looked at one walk, for which no way is found, so it never came to the straightening, and it failed at random on a busy machine. It takes three walks now and counts each step by the shortest of three goes.

`route` had become a search that hands out steps, and six tests of ways on foot asked only whether it gave something, which a search always does. `route` gives the way again, and `seekRoute` is the search, as with `landing` and `flight`.
