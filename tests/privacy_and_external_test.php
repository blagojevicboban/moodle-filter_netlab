<?php
// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

namespace filter_netlab;

use context_course;
use core_privacy\local\metadata\collection;
use core_privacy\local\request\approved_contextlist;
use core_privacy\local\request\writer;
use filter_netlab\external\get_my_work;
use filter_netlab\external\save_work;
use filter_netlab\privacy\provider;

/**
 * Unit tests for NetLab Privacy API, external work services and filter deduplication.
 *
 * @package    filter_netlab
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 * @covers     \filter_netlab\privacy\provider
 * @covers     \filter_netlab\external\save_work
 * @covers     \filter_netlab\external\get_my_work
 */
final class privacy_and_external_test extends \advanced_testcase {
    /**
     * Saving, reading, clearing and exporting/deleting student working copies via Privacy API.
     */
    public function test_save_get_and_privacy_lifecycle(): void {
        global $DB;
        $this->resetAfterTest();

        $course = $this->getDataGenerator()->create_course();
        $student = $this->getDataGenerator()->create_and_enrol($course, 'student');
        $context = context_course::instance($course->id);

        $this->setUser($student);
        $state = json_encode(['devices' => [['id' => 'PC1', 'type' => 'pc']], 'links' => []]);

        // Save working copy.
        $res = save_work::execute($context->id, 'ex1', $state);
        $this->assertTrue($res['saved']);

        // Read it back.
        $mine = get_my_work::execute($context->id, 'ex1');
        $this->assertSame($state, $mine['state']);
        $this->assertGreaterThan(0, $mine['timemodified']);

        // Privacy metadata lists both tables.
        $collection = provider::get_metadata(new collection('filter_netlab'));
        $names = array_map(fn($item) => $item->get_name(), $collection->get_collection());
        $this->assertContains('filter_netlab_work', $names);
        $this->assertContains('filter_netlab_live', $names);

        // Context list includes the course context for the student.
        $contextlist = provider::get_contexts_for_userid($student->id);
        $this->assertContains((int) $context->id, array_map('intval', $contextlist->get_contextids()));

        // Export writes user data.
        $approved = new approved_contextlist($student, 'filter_netlab', [$context->id]);
        provider::export_user_data($approved);
        $exported = writer::with_context($context)->get_data([get_string('privacy:path', 'filter_netlab')]);
        $this->assertNotEmpty($exported->copies);
        $this->assertSame('ex1', $exported->copies[0]->exercise);

        // Delete removes the student's records.
        provider::delete_data_for_user($approved);
        $this->assertSame(0, $DB->count_records('filter_netlab_work', ['userid' => $student->id]));

        // Saving empty state removes an existing copy cleanly.
        save_work::execute($context->id, 'ex2', $state);
        $cleared = save_work::execute($context->id, 'ex2', '');
        $this->assertFalse($cleared['saved']);
        $this->assertSame(0, $DB->count_records('filter_netlab_work', ['userid' => $student->id, 'workkey' => 'ex2']));
    }

    /**
     * Filtering multiple NetLab embeds on the same page schedules viewer::init only once.
     *
     * @covers \filter_netlab\text_filter
     */
    public function test_filter_deduplicates_js_call_amd(): void {
        global $PAGE;
        $this->resetAfterTest();

        $PAGE = new \moodle_page();
        $PAGE->set_url('/');
        $PAGE->set_context(\context_system::instance());

        $filter = new text_filter(\context_system::instance(), []);
        $embed = '<div class="netlab-embed" data-netlab="1" data-preset="basic_lan"></div>';
        $filter->filter($embed);
        $afterfirst = $PAGE->requires->get_end_code();
        $this->assertStringContainsString('filter_netlab/viewer', $afterfirst);

        $filter->filter($embed);
        $filter->filter($embed);
        $afterthree = $PAGE->requires->get_end_code();
        $this->assertSame($afterfirst, $afterthree);
    }
}
