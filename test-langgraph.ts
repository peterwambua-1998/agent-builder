// Test script to verify LangGraph integration
import { LangGraphKnowledgeAgent } from './apps/knowledge-base/src/agents/langgraph-knowledge-agent';
import { SqlCatalogService } from './apps/knowledge-base/src/tools/sql-catalog';
//import { ModernRagAgent } from "./apps/knowledge-base/src/chat/langchain-agent";

async function testLangGraphAgent() {
  console.log('Testing LangGraph Knowledge Agent...\n');

  try {
    // Initialize services
    const sqlCatalogService = new SqlCatalogService();
    // const agent = new ModernRagAgent()

    // Test query 1: Document search
    console.log('Test 1: Document Search');
    const docResult = await agent.query({
      query: 'What information do you have about our products?',
      projectId: 'b8a504f6-c4b1-48a6-9c19-2788c67781d1',
      dataSourceIds: ['1caa18eb-53b6-4f1f-bcc2-810175db26e8'],
      includeCatalog: false,
      userId: "05224-3910-8331-a0a1-a7afda8a7282",
    });
    console.log('Answer:', docResult.answer);
    console.log('Sources:', docResult.sources);
    console.log('Tools Used:', docResult.toolsUsed);
    console.log('\n---\n');

    // Test query 2: Catalog search
    console.log('Test 2: Catalog Search');
    const catalogResult = await agent.query({
      query: 'Show me all available products',
      projectId: 'b8a504f6-c4b1-48a6-9c19-2788c67781d1',
      dataSourceIds: [],
      includeCatalog: true,
      userId: 'test-user-123'
    });
    console.log('Answer:', catalogResult.answer);
    console.log('Sources:', catalogResult.sources);
    console.log('Tools Used:', catalogResult.toolsUsed);
    console.log('\n---\n');

    // Test query 3: Combined search
    console.log('Test 3: Combined Document and Catalog Search');
    const combinedResult = await agent.query({
      query: 'What products do we offer and what documentation is available?',
      projectId: 'b8a504f6-c4b1-48a6-9c19-2788c67781d1',
      dataSourceIds: ['1caa18eb-53b6-4f1f-bcc2-810175db26e8'],
      includeCatalog: true,
      userId: 'test-user-123'
    });
    console.log('Answer:', combinedResult.answer);
    console.log('Sources:', combinedResult.sources);
    console.log('Tools Used:', combinedResult.toolsUsed);

    console.log('\n✅ All tests completed successfully!');
  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  testLangGraphAgent().catch(console.error);
}

export { testLangGraphAgent };