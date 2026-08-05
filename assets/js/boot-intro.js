/**
 * Boot intro entry - mounts cinematic IntroSequence + home entrance handoff.
 */
import { IntroSequence } from "../../src/intro/IntroSequence.js";
import {
  bindIntroEntrance,
  useHomeEntrance,
} from "../../src/entrance/HomeEntrance.js";

const entrance = useHomeEntrance();
bindIntroEntrance(entrance);
IntroSequence();
