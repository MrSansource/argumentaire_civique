import test from "node:test";
import assert from "node:assert/strict";
import { initial, example, canLink, matches, parseLibrary, place, unpin, WIDTH, height } from "../src/app/atelier/model.ts";

test("Un même sujet retrouve des objets différents et se combine à une recherche sans accents", () => {
  const results = initial.items.filter(i=>matches(i,"reciprocite","","voisinage"));
  assert.deepEqual(results.map(i=>i.id),["aide"]);
  assert.ok(new Set(initial.items.filter(i=>matches(i,"","","entraide")).map(i=>i.kind)).size>=4);
});

test("Une même raison accepte une autre lecture, sans lien réflexif, fantôme ou doublon", () => {
  const support=example.edges.find(e=>e.verb==="soutient");
  assert.ok(!canLink(example,support));
  assert.ok(canLink(example,{...support,verb:"nuance"}));
  assert.ok(!canLink(example,{...support,from:support.to}));
  assert.ok(!canLink(example,{...support,to:"absent"}));
  const result=unpin(example,support.to);
  assert.equal(result.edges.length,2);
  assert.ok(initial.items.some(i=>i.id===support.to));
  assert.equal(example.edges.length,5);
});

test("La copie complète préserve l’argument et refuse les sources actives ou les liens orphelins", () => {
  assert.deepEqual(parseLibrary(JSON.stringify(initial)),initial);
  const invalid=structuredClone(initial);
  invalid.items[0].url="javascript:alert(1)";
  assert.throws(()=>parseLibrary(JSON.stringify(invalid)));
  invalid.items[0].url="https://example.org";
  invalid.maps[0].pins.shift();
  assert.throws(()=>parseLibrary(JSON.stringify(invalid)));
});

test("L’ajout automatique laisse les cartes existantes accessibles, y compris les illustrations",()=>{
  const pins=[...example.pins];
  for(const item of initial.items.filter(i=>!pins.some(p=>p.id===i.id))){
    const pos=place(pins,{x:347,y:77});
    for(const pin of pins){
      assert.ok(Math.abs(pin.x-pos.x)>WIDTH || Math.abs(pin.y-pos.y)>Math.max(height(item),height(initial.items.find(i=>i.id===pin.id))));
    }
    pins.push({...pos,id:item.id});
  }
});
