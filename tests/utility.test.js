const assert=require('assert');
const {utilityAssessment}=require('../utility.js');
let r=utilityAssessment({utilityType:'water',nation:'england',paymentDifficulty:'yes',arrears:500,meterType:'metered',vulnerability:'yes',children:3,medicalWaterUse:'no'});
assert(r.actions.some(x=>/WaterSure/i.test(x)));
assert(r.actions.some(x=>/payment/i.test(x)));
assert(r.sources.length>=2);
r=utilityAssessment({utilityType:'energy',nation:'england',paymentDifficulty:'yes',arrears:800,vulnerability:'yes',prepayment:'yes'});
assert(r.actions.some(x=>/payment plan/i.test(x)));
assert(r.actions.some(x=>/Priority Services Register/i.test(x)));
assert(r.actions.some(x=>/prepayment/i.test(x)));
r=utilityAssessment({utilityType:'water',nation:'scotland',paymentDifficulty:'yes',arrears:100});
assert(r.actions.some(x=>/Scotland/i.test(x)));
assert(!r.actions.some(x=>/WaterSure eligibility/i.test(x)));

r=utilityAssessment({utilityType:'water',nation:'northern-ireland',paymentDifficulty:'yes',arrears:100,meterType:'metered',children:3});
assert(r.actions.some(x=>/Northern Ireland/i.test(x)));
assert(!r.actions.some(x=>/WaterSure eligibility/i.test(x)));

r=utilityAssessment({utilityType:'water',nation:'wales',paymentDifficulty:'yes',arrears:0,meterType:'metered',medicalWaterUse:'yes'});
assert(r.actions.some(x=>/WaterSure eligibility/i.test(x)));
assert(r.evidence.some(x=>/medical/i.test(x)));

r=utilityAssessment({utilityType:'energy',nation:'england',paymentDifficulty:'no',arrears:0,vulnerability:'no',supplierProblem:'yes'});
assert(r.actions.some(x=>/complaints process/i.test(x)));
assert(r.evidence.some(x=>/meter readings/i.test(x)));
assert(r.safeBoundary.includes('not a guarantee of eligibility'));

console.log('Utility assessment tests passed');
