import { test } from "node:test";
import assert from "node:assert/strict";
import { freshV2 } from "../src/campaign/book.ts";
import { houses } from "../src/shared/rf_court.ts";
import { seatGuide } from "../src/shared/rf_seat_guide.ts";
import { startTrial } from "../src/campaign/crossing.ts";
import { missing } from "../src/shared/rf_dominion.ts";

test("Each unfinished seat points to an available contact after the crossing",()=>{
 const s=freshV2(3);startTrial(s);
 for(const id of ["bram","aldric","cedric"] as const)s.actors[id].knownFacts.push("sworn_to_player");
 for(const [name] of houses){
 const step=seatGuide(s,name);
 assert.equal(step?.name,name);assert(step);
 assert.deepEqual(missing(s,step.id),[]);
 }
 s.actors.sable.suspicion=2;
 assert.match(seatGuide(s,"Merchant Guild")?.example??"",/suspicion/);
 s.actors.sable.knownFacts.push("sworn_to_player");
 assert.equal(seatGuide(s,"Merchant Guild")?.id,"vex");
 for(const [,chief,operator] of houses)for(const id of [chief,operator])s.actors[id].knownFacts.push("sworn_to_player");
 assert.equal(seatGuide(s),undefined);
});
