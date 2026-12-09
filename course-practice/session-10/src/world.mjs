import { World, setWorldConstructor, setDefaultTimeout } from '@cucumber/cucumber';
class CoachWorld extends World {}
setWorldConstructor(CoachWorld);
setDefaultTimeout(15000);
