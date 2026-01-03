import pkg from '@prisma/client';

const { PrismaClient } = pkg;
const prisma = new PrismaClient();

async function checkData() {
  try {
    const journals = await prisma.journalEntry.count();
    const coa = await prisma.chartOfAccount.count();
    const tb = await prisma.trialBalance.count();
    const pc = await prisma.periodClose.count();

    console.log('\n=== GL DATA CHECK ===');
    console.log('Journal Entries:', journals);
    console.log('Chart of Accounts:', coa);
    console.log('Trial Balance:', tb);
    console.log('Period Close:', pc);

    // Check if any journals exist
    if (journals > 0) {
      const firstJournal = await prisma.journalEntry.findFirst({
        include: { entry_details: true },
      });
      console.log('\nFirst Journal Entry:');
      console.log(firstJournal);
    } else {
      console.log('\n⚠️ No journal entries found - need to reseed');
    }

    // Check periods
    const periods = await prisma.periodClose.findMany();
    console.log('\nAvailable Periods:');
    periods.forEach((p) => {
      console.log(`  - ${p.fiscal_period}: ${p.status}`);
    });
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkData();
