@echo off
cd C:\Users\henna\OneDrive\Desktop\D4MFG\aagyabiotechs-main\aagyabiotechs-main\server

echo Starting seed master...
node src\seedMaster.js

echo Starting seed equipment...
node src\seedEquipment.js

echo Starting seed BOMs...
node src\seedBOMs.js

echo Starting seed production workspace...
node src\seedProductionWorkspace.js

echo Starting seed finance...
node seedFinance.js

echo Starting seed AR/AP...
node seedARAPData.js

echo Starting seed manufacturing finance...
node seedManufacturingFinance.js

echo All seeding complete!
