import JSZip from 'jszip';
import { ProjectConfig } from '../../types';

export function generateAiModule(zip: JSZip, config: ProjectConfig, basePackagePath: string, basePackage: string) {
  if (!config.features.springAi) return;

  const aiPackagePath = `${basePackagePath}/ai`;
  const aiPackage = `${basePackage}.ai`;

  // 1. Core integration
  zip.file(`${aiPackagePath}/core/LLMClientService.java`, `package ${aiPackage}.core;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.stereotype.Service;

@Service
public class LLMClientService {

    private final ChatClient chatClient;

    public LLMClientService(ChatClient.Builder chatClientBuilder) {
        this.chatClient = chatClientBuilder.build();
    }

    public String generateResponse(String prompt) {
        return this.chatClient.prompt()
                .user(prompt)
                .call()
                .content();
    }
}
`);

  // 2. Prompts utilities
  zip.file(`${aiPackagePath}/prompts/PromptTemplates.java`, `package ${aiPackage}.prompts;

import org.springframework.ai.chat.prompt.PromptTemplate;
import java.util.Map;

public class PromptTemplates {
    public static final String RAG_SYSTEM_PROMPT = """
        You are a helpful assistant. Use the following context to answer the user's question.
        If the answer is not contained within the context, say "I don't have enough information."
        
        Context:
        {context}
        """;

    public static String buildRagPrompt(String context) {
        PromptTemplate template = new PromptTemplate(RAG_SYSTEM_PROMPT);
        return template.render(Map.of("context", context));
    }
}
`);

  // 3. RAG / Vector DB
  zip.file(`${aiPackagePath}/rag/VectorStoreService.java`, `package ${aiPackage}.rag;

import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class VectorStoreService {

    private final VectorStore vectorStore;

    public VectorStoreService(VectorStore vectorStore) {
        this.vectorStore = vectorStore;
    }

    public void addDocuments(List<Document> documents) {
        this.vectorStore.add(documents);
    }

    public List<Document> searchSemantically(String query, int maxResults) {
        return this.vectorStore.similaritySearch(
            SearchRequest.query(query).withTopK(maxResults)
        );
    }
}
`);

  // 4. Processing (Chunking representation)
  zip.file(`${aiPackagePath}/processing/DocumentProcessor.java`, `package ${aiPackage}.processing;

import org.springframework.ai.document.Document;
import org.springframework.ai.transformer.splitter.TokenTextSplitter;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class DocumentProcessor {

    public List<Document> splitDocuments(List<Document> documents) {
        TokenTextSplitter textSplitter = new TokenTextSplitter();
        return textSplitter.apply(documents);
    }
}
`);

  // 5. Inference / Complete Flow
  zip.file(`${aiPackagePath}/inference/RagEngine.java`, `package ${aiPackage}.inference;

import ${aiPackage}.core.LLMClientService;
import ${aiPackage}.prompts.PromptTemplates;
import ${aiPackage}.rag.VectorStoreService;
import org.springframework.ai.document.Document;
import org.springframework.stereotype.Service;

import java.util.stream.Collectors;

@Service
public class RagEngine {

    private final VectorStoreService vectorStoreService;
    private final LLMClientService llmClient;

    public RagEngine(VectorStoreService vectorStoreService, LLMClientService llmClient) {
        this.vectorStoreService = vectorStoreService;
        this.llmClient = llmClient;
    }

    public String askQuestion(String userQuestion) {
        // 1. Retrieve similar documents
        var contextDocs = vectorStoreService.searchSemantically(userQuestion, 3);
        
        // 2. Format context
        String context = contextDocs.stream()
                .map(Document::getContent)
                .collect(Collectors.joining("\\n\\n"));

        // 3. Prepare system prompt
        String formattedSystemPrompt = PromptTemplates.buildRagPrompt(context);
        
        // 4. Generate final answer passing both context and original question
        String combinedPrompt = formattedSystemPrompt + "\\n\\nUser Question: " + userQuestion;
        return llmClient.generateResponse(combinedPrompt);
    }
}
`);
}
