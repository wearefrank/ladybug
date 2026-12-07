/*
   Copyright 2026 WeAreFrank!

   Licensed under the Apache License, Version 2.0 (the "License");
   you may not use this file except in compliance with the License.
   You may obtain a copy of the License at

       http://www.apache.org/licenses/LICENSE-2.0

   Unless required by applicable law or agreed to in writing, software
   distributed under the License is distributed on an "AS IS" BASIS,
   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   See the License for the specific language governing permissions and
   limitations under the License.
*/
package org.wearefrank.ladybug.test.junit.storage;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.wearefrank.ladybug.Report;
import org.wearefrank.ladybug.storage.StorageException;
import org.wearefrank.ladybug.storage.xml.XmlStorage;

/**
 * Reproduces the bug where "Delete All" in the test tab only deletes one of two copies of the same report and the
 * backend answers with HTTP 500 (NullPointerException in {@link XmlStorage#delete(Report)}).
 * <p>
 * The report xml files used here have storageId 0. XMLEncoder does not write that as a literal value: it captures
 * the cached Integer 0 with {@code <void id="Integer0" property="level"/>} (a call to Checkpoint.getLevel()) and
 * writes the storageId as {@code <object idref="Integer0"/>}. The safe XMLDecoder rejects the call to getLevel(),
 * so the storageId is never set and XmlStorage assigns a temporary negative storage id that changes as soon as a
 * file is deleted.
 * <p>
 * The first two tests describe the correct behavior and fail as long as the bug is present. The third test checks
 * that a report stored in an empty XmlStorage gets the initial storage id 1000000, which XmlStorage uses to reserve
 * lower storage ids for human editable report xml.
 */
public class TestXmlStorageIntegerBackReference {
	private static final String RESOURCE_FOLDER = "/org/wearefrank/ladybug/test/junit/storage/xml/";
	private static final String REPORT = "My report.report.xml";
	private static final String REPORT_COPY = "My report (2).report.xml";

	@TempDir
	Path reportsFolder;

	private XmlStorage storage;

	@BeforeEach
	public void setUp() throws StorageException {
		storage = new XmlStorage();
		storage.setName("XmlTestStorage");
		storage.setReportsFolder(reportsFolder.toAbsolutePath().toString());
		storage.init();
	}

	@Test
	public void storageIdIsReadFromIntegerBackReference() throws Exception {
		copyResource(REPORT);
		// Set a breakpoint here and step into getStorageIds() -> XmlStorage.getReports() -> readReportFromFile()
		List<Integer> storageIds = storage.getStorageIds();
		assertEquals(List.of(0), storageIds, "storageId written by XMLEncoder should survive reading the report xml");
		Report report = storage.getReport(0);
		assertNotNull(report);
		assertEquals("My report", report.getName());
	}

	@Test
	public void clearDeletesTwoCopiesOfTheSameReport() throws Exception {
		copyResource(REPORT);
		copyResource(REPORT_COPY);
		assertDoesNotThrow(() -> storage.clear());
		if (!Files.exists(reportsFolder)) {
			return;
		}
		try (var remainingFiles = Files.list(reportsFolder)) {
			assertEquals(List.of(), remainingFiles.map(p -> p.getFileName().toString()).toList());
		}
	}

	@Test
	public void reportStoredInEmptyStorageGetsInitialStorageIdThatSurvivesReading() throws Exception {
		copyResource(REPORT);
		Report report = storage.getReport(storage.getStorageIds().get(0));
		storage.clear();
		storage.store(report);
		assertEquals(1000000, report.getStorageId());
		// A new instance has nothing cached and reads the report xml from file
		XmlStorage otherStorage = new XmlStorage();
		otherStorage.setName("OtherXmlTestStorage");
		otherStorage.setReportsFolder(reportsFolder.toAbsolutePath().toString());
		otherStorage.init();
		assertEquals(List.of(1000000), otherStorage.getStorageIds());
	}

	private void copyResource(String fileName) throws IOException {
		try (InputStream in = getClass().getResourceAsStream(RESOURCE_FOLDER + fileName)) {
			assertNotNull(in, "Test resource not found: " + fileName);
			Files.copy(in, reportsFolder.resolve(fileName));
		}
	}
}
